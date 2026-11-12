import OverviewTab from './OverviewTab.jsx';
import TopicsTab from './TopicsTab.jsx';
import WeakTab from './WeakTab.jsx';
import ContestsTab from './ContestsTab.jsx';
import HistoryTab from './HistoryTab.jsx';
import AiCoachingTab from '../ai/AiCoachingTab.jsx';
import PrepPlanTab from '../ai/PrepPlanTab.jsx';
import ChatbotPanel from '../ai/ChatbotPanel.jsx';

// Maps a tab id -> component. PlatformPage decides which tabs to show from capabilities.
export const leetcodeViews = {
  overview: OverviewTab,
  topics: TopicsTab,
  weak: WeakTab,
  contests: ContestsTab,
  history: HistoryTab,
  coaching: AiCoachingTab,
  plan: PrepPlanTab,
  mentor: ChatbotPanel,
};
export default leetcodeViews;
