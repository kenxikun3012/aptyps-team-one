import { DiscussionGroup } from "@/components/discussion-group";
export default async function GroupPage({ params }: { params: Promise<{ groupId: string }> }) { const { groupId } = await params; return <DiscussionGroup groupId={groupId} />; }
