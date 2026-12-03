import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "./layout/AppLayout";
import { OverviewPage } from "../features/dashboard/OverviewPage";
import { JobsPage } from "../features/jobs/JobsPage";
import { JobFormPage } from "../features/jobs/JobFormPage";
import { JobDetailPage } from "../features/jobs/JobDetailPage";
import { ResumesPage } from "../features/resumes/ResumesPage";
import { AnalysesPage } from "../features/analyses/AnalysesPage";
import { RankingPage } from "../features/analyses/RankingPage";
import { JobDashboardPage } from "../features/dashboard/JobDashboardPage";
import { ComparisonPage } from "../features/candidates/ComparisonPage";
import { CandidateDetailPage } from "../features/candidates/CandidateDetailPage";
import { AiSettingsPage } from "../features/ai-settings/AiSettingsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "vagas", element: <JobsPage /> },
      { path: "vagas/nova", element: <JobFormPage /> },
      { path: "vagas/:jobId", element: <JobDetailPage /> },
      { path: "vagas/:jobId/editar", element: <JobFormPage /> },
      { path: "vagas/:jobId/curriculos", element: <ResumesPage /> },
      { path: "vagas/:jobId/analises", element: <AnalysesPage /> },
      { path: "vagas/:jobId/ranking", element: <RankingPage /> },
      { path: "vagas/:jobId/dashboard", element: <JobDashboardPage /> },
      { path: "vagas/:jobId/comparacao", element: <ComparisonPage /> },
      { path: "vagas/:jobId/candidatos/:analysisId", element: <CandidateDetailPage /> },
      { path: "configuracoes/ia", element: <AiSettingsPage /> },
    ],
  },
]);
