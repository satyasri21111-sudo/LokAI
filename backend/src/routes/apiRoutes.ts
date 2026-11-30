import { Router } from 'express';
import {
  checkSingleEligibility,
  getHealth,
  getSchemeApplicationSteps,
  getSchemeById,
  getSchemeDocuments,
  handleChatTurn,
  listSchemes,
  matchEligibility,
  synthesizeSpeech,
} from '../controllers/lokaiController';

export const apiRouter = Router();

apiRouter.get('/health', getHealth);
apiRouter.get('/schemes', listSchemes);
apiRouter.get('/schemes/:id', getSchemeById);
apiRouter.get('/schemes/:id/documents', getSchemeDocuments);
apiRouter.get('/schemes/:id/application-steps', getSchemeApplicationSteps);
apiRouter.post('/chat', handleChatTurn);
apiRouter.post('/eligibility/check', checkSingleEligibility);
apiRouter.post('/eligibility/match', matchEligibility);
apiRouter.post('/speech/synthesize', synthesizeSpeech);
