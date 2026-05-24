import { BrowserRouter, Routes, Route } from 'react-router';
import { DashboardLayout } from './components/DashboardLayout';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { ClaimSubmission } from './components/ClaimSubmission';
import { ClaimDetails } from './components/ClaimDetails';
import { FraudDetection } from './components/FraudDetection';
import { HumanReview } from './components/HumanReview';
import { AgentMonitoring } from './components/AgentMonitoring';
import { ActiveClaims } from './components/ActiveClaims';

export default function App() {
  return (
    <BrowserRouter>
      <DashboardLayout>
        <Routes>
          <Route path="/" element={<ExecutiveDashboard />} />
          <Route path="/submit" element={<ClaimSubmission />} />
          <Route path="/claims" element={<ActiveClaims />} />
          <Route path="/claims/:id" element={<ClaimDetails />} />
          <Route path="/fraud" element={<FraudDetection />} />
          <Route path="/review" element={<HumanReview />} />
          <Route path="/monitoring" element={<AgentMonitoring />} />
        </Routes>
      </DashboardLayout>
    </BrowserRouter>
  );
}
