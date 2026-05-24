Design a modern enterprise-grade AI Insurance Claims Processing Dashboard powered by LangGraph multi-agent workflows.

The platform automates insurance claim intake, document analysis, image assessment, fraud detection, human review, and settlement generation.

The UI should look like a production SaaS product used by insurance companies and claim adjusters.

Use a clean enterprise design similar to Stripe Dashboard, Linear, Datadog, Retool, Salesforce, or Guidewire.

Color palette:

Primary: Blue
Secondary: Indigo
Success: Green
Warning: Amber
Risk/Fraud: Red
Background: Light Gray and White

Style:

Modern SaaS
Glassmorphism accents
Rounded cards
Rich data visualizations
AI-centric workflow indicators
SCREEN 1 — Executive Dashboard

Header:

AI Insurance Claims Automation Platform

Subtitle:

LangGraph-powered intelligent claims processing system

Top KPIs:

Total Claims Processed
Active Claims
Pending Human Reviews
Auto Approved Claims
Fraud Alerts
Total Settlement Value

Display KPI cards with trend indicators.

Claims Pipeline Visualization

Create a horizontal workflow tracker.

Claim Submission
→ Document Analysis
→ Image Analysis
→ Fraud Detection
→ Human Review
→ Settlement Generation
→ Report Creation

Each stage should show:

Number of claims
Success rate
Current queue size

Include progress bars.

AI Performance Metrics

Charts:

Claims Processed Per Day

(Line chart)

Fraud Detection Accuracy

(Gauge chart)

Claim Status Distribution

(Donut chart)

Statuses:

Processing
Approved
Rejected
Pending Review
Recent Claims Table

Columns:

Claim ID
Policy Number
Status
Fraud Score
Demanded Amount
Granted Amount
Submission Date

Status badges:

Processing
Pending Review
Approved
Rejected

Include row actions:

Open Claim
Generate Report
Escalate
SCREEN 2 — Claim Submission

Title:

Submit New Claim

Large form matching backend schema.

Fields:

Policy Number

Claim Description

(multiline)

Demanded Amount

(currency input)

Upload Insurance Documents

Drag-and-drop zone

Supported:

PDF
DOCX

Upload Damage Images

Image uploader

Multi-image support

Display uploaded files as cards.

Submit Button:

"Start AI Processing"

SCREEN 3 — Active Claim Details

Claim Header

Display:

Claim ID

Example:

CLM-9A7F3B21

Status Badge

Current Stage

Submission Timestamp

Claim Narrative Card

Show:

Customer Description

Extracted Key Information

AI Summary

Confidence Score

Uploaded Images Section

Image gallery grid.

Show:

Damage Photos
Vehicle Photos
Incident Photos

Each card displays:

Thumbnail
Upload Date
AI Analysis Status
AI Image Assessment Panel

Visual computer vision card.

Detected Damage:

Bumper Damage
Windshield Crack
Side Door Dent

Damage Severity:

Minor / Moderate / Severe

Estimated Repair Cost

Confidence %

Include:

Bounding box overlays on images.

Heatmap-style visualization.

Insurance Document Analysis

Split layout.

Left:

Document Preview

PDF viewer

Right:

Extracted Information

Policy Number

Coverage Type

Coverage Limit

Expiry Date

Policy Status

Extraction Confidence

Display OCR confidence bars.

SCREEN 4 — Fraud Detection Center

Dedicated risk assessment page.

Large Fraud Risk Score

Example:

82 / 100

Color-coded gauge.

Risk Categories:

Low
Medium
High
Critical
Fraud Analysis Card

Display output from:

fraud_analysis

Example sections:

Identity Verification

Duplicate Claim Detection

Image Manipulation Detection

Historical Pattern Analysis

Policy Consistency Check

Behavioral Risk Indicators

Each item gets:

Pass
Warning
Failed

status icon.

AI Reasoning Timeline

Display LangGraph execution flow.

Claim Submitted

↓

Document Agent

↓

Image Agent

↓

Fraud Agent

↓

Decision Agent

↓

Human Review Agent

↓

Report Agent

Show timestamps and outputs.

SCREEN 5 — Human Review Workspace

Only visible for:

status = pending_human_review

Large warning banner:

Claim Requires Manual Review

Review Summary

Show:

Fraud Score

AI Recommendation

Risk Factors

Demanded Amount

Predicted Settlement

Decision Panel

Buttons:

Approve Claim

Reject Claim

Request Additional Documents

Escalate Investigation

Settlement Input

Grant Amount

Numeric field

Decision Notes

Multiline text box

Submit Review

SCREEN 6 — Settlement & Report Center

Display:

Final Decision

Approved / Rejected

Granted Amount

Settlement Breakdown

Payment Status

Generated PDF Report

Download Report Button

Audit Trail

Timeline:

Claim Submitted

Documents Uploaded

OCR Complete

Image Analysis Complete

Fraud Analysis Complete

Human Review

Settlement Generated

PDF Report Created

Each event includes:

Timestamp

System Actor

Action Taken

LangGraph Monitoring Panel

Special hackathon showcase section.

Show agent nodes visually:

Claim Intake Agent

Document Processing Agent

Image Analysis Agent

Fraud Detection Agent

Decision Agent

Human Review Agent

Report Generator Agent

Use node-and-edge graph visualization similar to LangGraph Studio.

Display:

Execution time

Token usage

Agent status

Success/failure indicators

Empty States

Design polished empty states for:

No Claims

No Images Uploaded

No Documents Uploaded

No Fraud Alerts

No Claims Awaiting Review

Final Deliverables

Generate:

Executive Dashboard
Claim Submission Page
Claim Details Page
Fraud Detection Center
Human Review Workspace
Settlement & Report Page
LangGraph Agent Monitoring Screen
Mobile Responsive Layout

The design should feel like a real AI-powered insurance operations platform capable of processing thousands of claims automatically using OCR, Computer Vision, Fraud Detection Models, Human-in-the-Loop Review, and LangGraph Multi-Agent Workflows.