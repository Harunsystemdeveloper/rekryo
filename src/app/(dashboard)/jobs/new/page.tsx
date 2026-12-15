import { redirect } from 'next/navigation'

// Den gamla annonssidan skrev direkt till databasen och gick förbi /api/jobs/create, och
// därmed förbi notisen om nya annonser. Alla annonser skapas nu via rekryterarens formulär.
export default function NewJobPage() {
  redirect('/recruiter/jobs/new')
}
