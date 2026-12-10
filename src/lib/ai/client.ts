import Anthropic from '@anthropic-ai/sdk'
import AnthropicBedrock from '@anthropic-ai/bedrock-sdk'

// En gemensam klient för alla AI-anrop. AI_PROVIDER väljer var anropen körs:
//
//   anthropic (standard)  Anthropics API. Bearbetningen sker i USA.
//   bedrock               Amazon Bedrock i den region som anges, t.ex. eu-north-1 (Stockholm).
//                         Med en EU-inferensprofil stannar anropen inom EU.
//
// Bedrock använder egna modell-id (inferensprofiler) som kopieras från AWS-konsolen till
// BEDROCK_MODEL_SONNET och BEDROCK_MODEL_HAIKU. De gissas inte här: ett fel id ska ge ett
// tydligt fel i stället för att anropen hamnar på en annan modell eller i en annan region.
//
// AWS-nycklarna har egna namn eftersom Vercel reserverar AWS_ACCESS_KEY_ID med flera.
//
// Sonnet 4.6 och Haiku 4.5 kräver @anthropic-ai/bedrock-sdk under 1.0 på Bedrock, så både
// den och @anthropic-ai/sdk ska ligga kvar på 0.x tills modellerna byts.

export type ModelTier = 'sonnet' | 'haiku'

// Modellernas namn i loggar och kostnadsberäkning, oavsett leverantör
export const MODEL_IDS: Record<ModelTier, string> = {
  sonnet: 'claude-sonnet-4-6',
  haiku: 'claude-haiku-4-5-20251001',
}

export const AI_PROVIDER: 'anthropic' | 'bedrock' = process.env.AI_PROVIDER === 'bedrock' ? 'bedrock' : 'anthropic'

// För texterna i policyn och sidfoten: behandlas AI-anropen inom EU?
export const AI_PROCESSED_IN_EU = AI_PROVIDER === 'bedrock' && (process.env.BEDROCK_REGION ?? '').startsWith('eu-')

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} saknas, men AI_PROVIDER=bedrock kräver den`)
  return value
}

// Bedrock saknar batches och token-räkning, så bara create och stream används
type MessagesClient = { messages: Pick<Anthropic['messages'], 'create' | 'stream'> }

let client: MessagesClient | null = null

export function ai(): MessagesClient {
  if (client) return client
  const created: MessagesClient = AI_PROVIDER === 'bedrock'
    ? new AnthropicBedrock({
        awsRegion: required('BEDROCK_REGION'),
        awsAccessKey: required('BEDROCK_ACCESS_KEY_ID'),
        awsSecretKey: required('BEDROCK_SECRET_ACCESS_KEY'),
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  client = created
  return created
}

// Modell-id att skicka i anropet för vald leverantör
export function model(tier: ModelTier): string {
  if (AI_PROVIDER === 'anthropic') return MODEL_IDS[tier]
  return required(tier === 'sonnet' ? 'BEDROCK_MODEL_SONNET' : 'BEDROCK_MODEL_HAIKU')
}
