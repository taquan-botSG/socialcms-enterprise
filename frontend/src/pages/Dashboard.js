import React, { useState, useCallback } from 'react';
import TopNav from '../components/Layout/TopNav';
import Sidebar from '../components/Layout/Sidebar';
import CalendarTool from '../components/Calendar/CalendarTool';
import GeneratorTool from '../components/Generator/GeneratorTool';
import AnalyticsTool from '../components/Analytics/AnalyticsTool';
import SchedulerTool from '../components/Scheduler/SchedulerTool';
import DraftsTool from '../components/Drafts/DraftsTool';
import TeamsTool from '../components/Teams/TeamsTool';
import ApprovalsTool from '../components/Approvals/ApprovalsTool';
import TemplatesTool from '../components/Templates/TemplatesTool';
import ListenersTool from '../components/Listeners/ListenersTool';
import HashtagsTool from '../components/Hashtags/HashtagsTool';
import BulkUploadTool from '../components/BulkUpload/BulkUploadTool';
import ComparisonTool from '../components/Comparison/ComparisonTool';
// Iteration 2 imports
import AdvancedAnalyticsTool from '../components/AdvancedAnalytics/AdvancedAnalyticsTool';
import AutomationTool from '../components/Automation/AutomationTool';
import InboxTool from '../components/Inbox/InboxTool';
import ReportsTool from '../components/Reports/ReportsTool';
import CompetitorsTool from '../components/Competitors/CompetitorsTool';
import InfluencersTool from '../components/Influencers/InfluencersTool';
import AIRecommendationsTool from '../components/AIRecommendations/AIRecommendationsTool';
// Iteration 3 imports
import WhiteLabelTool from '../components/WhiteLabel/WhiteLabelTool';
import AgencyTool from '../components/Agency/AgencyTool';
import PermissionsTool from '../components/Permissions/PermissionsTool';
import ComplianceTool from '../components/Compliance/ComplianceTool';
import WebhooksTool from '../components/Webhooks/WebhooksTool';
import SecurityTool from '../components/Security/SecurityTool';
import CalendarShareTool from '../components/CalendarShare/CalendarShareTool';
import BenchmarksTool from '../components/Benchmarks/BenchmarksTool';
import MobileAPITool from '../components/MobileAPI/MobileAPITool';
import AdvancedSearchTool from '../components/AdvancedSearch/AdvancedSearchTool';
import './Dashboard.css';

export default function Dashboard() {
  const [activePlatform, setActivePlatform] = useState('twitter');
  const [activeTool, setActiveTool] = useState('calendar');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleToolChange = useCallback((tool) => {
    setActiveTool(tool);
    setSidebarOpen(false); // close drawer on mobile after selection
  }, []);

  const renderTool = () => {
    switch (activeTool) {
      case 'calendar': return <CalendarTool platform={activePlatform} />;
      case 'generate': return <GeneratorTool platform={activePlatform} />;
      case 'analytics': return <AnalyticsTool platform={activePlatform} />;
      case 'scheduler': return <SchedulerTool platform={activePlatform} />;
      case 'drafts': return <DraftsTool platform={activePlatform} />;
      case 'teams': return <TeamsTool />;
      case 'approvals': return <ApprovalsTool />;
      case 'templates': return <TemplatesTool />;
      case 'listeners': return <ListenersTool />;
      case 'hashtags': return <HashtagsTool platform={activePlatform} />;
      case 'bulk-upload': return <BulkUploadTool />;
      case 'comparison': return <ComparisonTool platform={activePlatform} />;
      // Iteration 2 tools
      case 'advanced-analytics': return <AdvancedAnalyticsTool platform={activePlatform} />;
      case 'automation': return <AutomationTool />;
      case 'inbox': return <InboxTool />;
      case 'reports': return <ReportsTool />;
      case 'competitors': return <CompetitorsTool />;
      case 'influencers': return <InfluencersTool />;
      case 'ai-recs': return <AIRecommendationsTool platform={activePlatform} />;
      // Iteration 3 tools
      case 'white-label': return <WhiteLabelTool />;
      case 'agency': return <AgencyTool />;
      case 'permissions': return <PermissionsTool />;
      case 'compliance': return <ComplianceTool />;
      case 'webhooks': return <WebhooksTool />;
      case 'security': return <SecurityTool />;
      case 'calendar-share': return <CalendarShareTool />;
      case 'benchmarks': return <BenchmarksTool />;
      case 'mobile-api': return <MobileAPITool />;
      case 'advanced-search': return <AdvancedSearchTool />;
      default: return <CalendarTool platform={activePlatform} />;
    }
  };

  return (
    <div className="dashboard">
      <TopNav
        activePlatform={activePlatform}
        onPlatformChange={setActivePlatform}
        onMenuToggle={() => setSidebarOpen((v) => !v)}
        sidebarOpen={sidebarOpen}
      />

      {/* Mobile drawer overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        activeTool={activeTool}
        onToolChange={handleToolChange}
        open={sidebarOpen}
      />

      <main className="dashboard__main">
        <div className="dashboard__content animate-fade-in" key={activeTool}>
          {renderTool()}
        </div>
      </main>
    </div>
  );
}
