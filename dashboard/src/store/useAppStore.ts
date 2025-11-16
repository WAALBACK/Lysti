import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { 
  User, 
  SessionData, 
  AnalysisResult, 
  AppState,
  ProductData,
  ProfitData 
} from '@/types';

interface AppStore extends AppState {
  // Actions
  setUser: (user: User | null) => void;
  setSession: (session: SessionData | null) => void;
  setCurrentAnalysis: (analysis: AnalysisResult | null) => void;
  addAnalysis: (analysis: AnalysisResult) => void;
  updateAnalysis: (id: string, updates: Partial<AnalysisResult>) => void;
  removeAnalysis: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Session management
  initializeFromExtension: (sessionData: SessionData) => void;
  validateSession: (sessionId: string, token: string) => Promise<boolean>;
  clearSession: () => void;
  
  // Analysis management
  createAnalysisFromSession: () => AnalysisResult | null;
  getAnalysisByProduct: (productUrl: string) => AnalysisResult | null;
  
  // Data management
  reset: () => void;
}

const initialState: AppState = {
  user: null,
  session: null,
  currentAnalysis: null,
  analyses: [],
  isLoading: false,
  error: null,
};

export const useAppStore = create<AppStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // Basic setters
        setUser: (user) => set({ user }, false, 'setUser'),
        
        setSession: (session) => set({ session }, false, 'setSession'),
        
        setCurrentAnalysis: (analysis) => 
          set({ currentAnalysis: analysis }, false, 'setCurrentAnalysis'),
        
        setLoading: (isLoading) => set({ isLoading }, false, 'setLoading'),
        
        setError: (error) => set({ error }, false, 'setError'),

        // Analysis management
        addAnalysis: (analysis) => 
          set((state) => ({
            analyses: [analysis, ...state.analyses]
          }), false, 'addAnalysis'),

        updateAnalysis: (id, updates) =>
          set((state) => ({
            analyses: state.analyses.map(analysis =>
              analysis.id === id ? { ...analysis, ...updates } : analysis
            ),
            currentAnalysis: state.currentAnalysis?.id === id 
              ? { ...state.currentAnalysis, ...updates }
              : state.currentAnalysis
          }), false, 'updateAnalysis'),

        removeAnalysis: (id) =>
          set((state) => ({
            analyses: state.analyses.filter(analysis => analysis.id !== id),
            currentAnalysis: state.currentAnalysis?.id === id 
              ? null 
              : state.currentAnalysis
          }), false, 'removeAnalysis'),

        // Session management
        initializeFromExtension: (sessionData) => {
          set({ 
            session: sessionData,
            error: null 
          }, false, 'initializeFromExtension');
          
          // Create analysis if we have product data
          if (sessionData.productData && sessionData.profitData) {
            const analysis = get().createAnalysisFromSession();
            if (analysis) {
              get().setCurrentAnalysis(analysis);
            }
          }
        },

        validateSession: async (sessionId, token) => {
          try {
            set({ isLoading: true, error: null });
            
            // This would typically make an API call to validate the session
            // For now, we'll simulate validation
            const isValid = sessionId && token && sessionId.length > 0 && token.length > 0;
            
            if (!isValid) {
              set({ 
                session: null, 
                error: 'Invalid session credentials',
                isLoading: false 
              });
              return false;
            }

            set({ isLoading: false });
            return true;
          } catch (error) {
            set({ 
              error: error instanceof Error ? error.message : 'Session validation failed',
              isLoading: false 
            });
            return false;
          }
        },

        clearSession: () => {
          set({ 
            session: null, 
            currentAnalysis: null,
            error: null 
          }, false, 'clearSession');
        },

        // Analysis creation
        createAnalysisFromSession: () => {
          const { session } = get();
          
          if (!session?.productData || !session?.profitData) {
            return null;
          }

          const analysis: AnalysisResult = {
            id: `analysis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            productData: session.productData,
            profitData: session.profitData,
            competitors: [], // Will be populated later
            recommendations: [], // Will be populated later
            performanceScore: 0, // Will be calculated later
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };

          return analysis;
        },

        getAnalysisByProduct: (productUrl) => {
          const { analyses } = get();
          return analyses.find(analysis => 
            analysis.productData.url === productUrl
          ) || null;
        },

        // Reset store
        reset: () => set(initialState, false, 'reset'),
      }),
      {
        name: 'jumia-optimizer-store',
        partialize: (state) => ({
          user: state.user,
          analyses: state.analyses,
          // Don't persist session data for security
        }),
      }
    ),
    {
      name: 'jumia-optimizer-store',
    }
  )
);