import corpus from './corpus.generated.json' with { type: 'json' };
import { createChatWorker } from './worker.js';

export default createChatWorker({ corpus });
