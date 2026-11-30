import { redirect } from 'next/navigation'
import { getPageMember, isLocalBoardRequest } from '@/modules/auth/server'
import TeamBoard from '@/modules/teamboard/components/team-board'

export default async function Page() {
  const member = await getPageMember()
  if (!member && !(await isLocalBoardRequest())) redirect('/login')
  return <TeamBoard signedIn={Boolean(member)} />
}
