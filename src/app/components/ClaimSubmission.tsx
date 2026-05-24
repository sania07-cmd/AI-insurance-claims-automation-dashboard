import { useRef, useState } from 'react';
import { Upload, FileText, Image, CheckCircle, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { CreateClaimResponse } from '../../types/claim';
import { createClaim, formatApiError, getBackendUrl, uploadDocument, uploadImage } from '../../services/api';

interface UploadedFileItem {
  id: string;
  name: string;
  url?: string;
}

type UploadKind = 'document' | 'image';

export function ClaimSubmission() {
  const navigate = useNavigate();
  const documentInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    policyNumber: '',
    description: '',
    demandedAmount: '',
  });
  const [documents, setDocuments] = useState<UploadedFileItem[]>([]);
  const [images, setImages] = useState<UploadedFileItem[]>([]);
  const [documentProgress, setDocumentProgress] = useState<number | null>(null);
  const [imageProgress, setImageProgress] = useState<number | null>(null);
  const [uploadingDocuments, setUploadingDocuments] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<CreateClaimResponse | null>(null);

  const openPicker = (kind: UploadKind) => {
    if (kind === 'document') {
      documentInputRef.current?.click();
      return;
    }

    imageInputRef.current?.click();
  };

  const uploadFiles = async (fileList: FileList | null, kind: UploadKind) => {
    if (!fileList || fileList.length === 0) {
      return;
    }

    setError(null);

    const files = Array.from(fileList);
    const setProgress = kind === 'document' ? setDocumentProgress : setImageProgress;
    const setUploading = kind === 'document' ? setUploadingDocuments : setUploadingImages;
    const addFiles = kind === 'document' ? setDocuments : setImages;
    const uploader = kind === 'document' ? uploadDocument : uploadImage;

    setUploading(true);

    try {
      for (const [index, file] of files.entries()) {
        setProgress(0);
        const uploaded = await uploader(file, (progress) => {
          setProgress(progress);
        });

        addFiles((current) => [
          ...current,
          {
            id: uploaded.file_id || `${kind}-${index}-${Date.now()}`,
            name: uploaded.file_name || file.name,
            url: uploaded.url,
          },
        ]);
      }
    } catch (requestError) {
      setError(formatApiError(requestError));
    } finally {
      setProgress(null);
      setUploading(false);
    }
  };

  const removeItem = (kind: UploadKind, id: string) => {
    if (kind === 'document') {
      setDocuments((current) => current.filter((item) => item.id !== id));
      return;
    }

    setImages((current) => current.filter((item) => item.id !== id));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmissionResult(null);

    try {
      setIsSubmitting(true);
      const response = await createClaim({
        description: formData.description,
        demanded_amount: Number(formData.demandedAmount),
        raw_docs: documents.map((item) => item.url ?? item.id),
        raw_images: images.map((item) => item.url ?? item.id),
        policy_number: formData.policyNumber || null,
      });

      const claimId = response.claim_id || response.claim?.id;
      if (!claimId) {
        throw new Error('Claim was created, but the backend did not return a claim_id.');
      }

      setSubmissionResult(response);
    } catch (requestError) {
      setError(formatApiError(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Submit New Claim</h1>
        <p className="text-gray-600">Fill out the form below to start AI-powered claim processing</p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-3">
          <RefreshCw size={16} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {submissionResult && (
        <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-5 text-sm text-green-900 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-green-950">Claim submitted successfully</p>
              <p className="mt-1">{submissionResult.message ?? 'The backend accepted the claim submission.'}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-green-700 border border-green-200">
              {submissionResult.status.replace('_', ' ')}
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg bg-white/80 p-3 border border-green-200">
              <p className="text-xs font-semibold uppercase tracking-wide text-green-700">Claim ID</p>
              <p className="mt-1 font-mono text-sm text-green-950">{submissionResult.claim_id}</p>
            </div>
            <div className="rounded-lg bg-white/80 p-3 border border-green-200">
              <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
                {submissionResult.status === 'pending_human_review' ? 'Fraud Score' : 'Settlement Amount'}
              </p>
              <p className="mt-1 font-semibold text-green-950">
                {submissionResult.status === 'pending_human_review'
                  ? `${submissionResult.fraud_score ?? 'N/A'}`
                  : submissionResult.granted_amount != null
                    ? `$${submissionResult.granted_amount.toLocaleString()}`
                    : 'Not provided'}
              </p>
            </div>
          </div>

          {submissionResult.status === 'pending_human_review' && submissionResult.fraud_analysis && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Fraud Analysis</p>
              <p className="mt-1">{submissionResult.fraud_analysis}</p>
            </div>
          )}

          {submissionResult.pdf_report_url && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Report</p>
              <a
                href={getBackendUrl(submissionResult.pdf_report_url)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex font-medium underline underline-offset-2"
              >
                Open PDF report
              </a>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate(submissionResult.status === 'pending_human_review' ? `/review?claimId=${submissionResult.claim_id}` : `/claims/${submissionResult.claim_id}`)}
              className="rounded-lg bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700"
            >
              {submissionResult.status === 'pending_human_review' ? 'Go to review' : 'View claim details'}
            </button>
            <button
              type="button"
              onClick={() => setSubmissionResult(null)}
              className="rounded-lg border border-green-200 bg-white px-4 py-2 font-medium text-green-700 hover:bg-green-100"
            >
              Submit another claim
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Claim Information</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Policy Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.policyNumber}
                onChange={(event) => setFormData({ ...formData, policyNumber: event.target.value })}
                placeholder="POL-2024-XXXX"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Claim Description <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                value={formData.description}
                onChange={(event) => setFormData({ ...formData, description: event.target.value })}
                placeholder="Describe the incident, damage, and circumstances..."
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Demanded Amount <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.demandedAmount}
                  onChange={(event) => setFormData({ ...formData, demandedAmount: event.target.value })}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Insurance Documents</h2>
          <input
            ref={documentInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={(event) => {
              void uploadFiles(event.target.files, 'document');
              event.currentTarget.value = '';
            }}
          />

          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors cursor-pointer"
            onClick={() => openPicker('document')}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void uploadFiles(event.dataTransfer.files, 'document');
            }}
          >
            <Upload className="mx-auto mb-4 text-gray-400" size={48} />
            <p className="text-gray-700 font-medium mb-1">Click to upload or drag and drop</p>
            <p className="text-sm text-gray-500">PDF or DOCX (max 10MB)</p>
          </div>

          {uploadingDocuments && documentProgress !== null && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
                <span>Uploading documents</span>
                <span>{documentProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="h-2 rounded-full bg-blue-600" style={{ width: `${documentProgress}%` }} />
              </div>
            </div>
          )}

          {documents.length > 0 && (
            <div className="mt-4 space-y-2">
              {documents.map((document) => (
                <div key={document.id} className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <FileText size={20} className="text-blue-600" />
                  <span className="text-sm text-gray-700 flex-1">{document.name}</span>
                  <button
                    type="button"
                    onClick={() => removeItem('document', document.id)}
                    className="text-sm text-red-600 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Damage Images</h2>
          <input
            ref={imageInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/jpg,image/heic"
            className="hidden"
            onChange={(event) => {
              void uploadFiles(event.target.files, 'image');
              event.currentTarget.value = '';
            }}
          />

          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors cursor-pointer"
            onClick={() => openPicker('image')}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void uploadFiles(event.dataTransfer.files, 'image');
            }}
          >
            <Image className="mx-auto mb-4 text-gray-400" size={48} />
            <p className="text-gray-700 font-medium mb-1">Click to upload or drag and drop</p>
            <p className="text-sm text-gray-500">PNG, JPG, HEIC (max 5MB each)</p>
          </div>

          {uploadingImages && imageProgress !== null && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
                <span>Uploading images</span>
                <span>{imageProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="h-2 rounded-full bg-blue-600" style={{ width: `${imageProgress}%` }} />
              </div>
            </div>
          )}

          {images.length > 0 && (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {images.map((image) => (
                <div key={image.id} className="relative group">
                  <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center border border-gray-300 overflow-hidden">
                    {image.url ? (
                      <img src={image.url} alt={image.name} className="h-full w-full object-cover" />
                    ) : (
                      <Image size={32} className="text-gray-400" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem('image', image.id)}
                    className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Remove
                  </button>
                  <p className="text-xs text-gray-600 mt-2 truncate">{image.name}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || uploadingDocuments || uploadingImages}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2 disabled:opacity-60"
          >
            {isSubmitting ? 'Submitting...' : 'Start AI Processing'}
            <CheckCircle size={20} />
          </button>
        </div>
      </form>
    </div>
  );
}
