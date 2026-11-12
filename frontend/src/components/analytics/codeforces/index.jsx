import OverviewTab from './OverviewTab.jsx';
import RatingTab from './RatingTab.jsx';
import TopicsTab from './TopicsTab.jsx';
import WeakTab from './WeakTab.jsx';
import ContestsTab from './ContestsTab.jsx';
import HistoryTab from './HistoryTab.jsx';
import AiCoachingTab from '../ai/AiCoachingTab.jsx';
import PrepPlanTab from '../ai/PrepPlanTab.jsx';
import ChatbotPanel from '../ai/ChatbotPanel.jsx';

export const codeforcesViews = {
  overview: OverviewTab,
  rating: RatingTab,
  topics: TopicsTab,
  weak: WeakTab,
  contests: ContestsTab,
  history: HistoryTab,
  coaching: AiCoachingTab,
  plan: PrepPlanTab,
  mentor: ChatbotPanel,
};
export default codeforcesViews;
