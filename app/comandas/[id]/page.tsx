import ComandaDetail from '@/components/comanda-detail';

export default async function ComandaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ComandaDetail orderId={id} />;
}
