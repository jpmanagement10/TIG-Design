import { protectServer } from "@/features/auth/utils";
import { ConceptGallery } from "@/features/ai/components/concept-gallery";

interface ConceptPageProps {
  params: {
    generationId: string;
  };
}

export default async function ConceptPage({ params }: ConceptPageProps) {
  await protectServer();

  return (
    <div className="max-w-screen-xl mx-auto py-8 px-4">
      <ConceptGallery generationId={params.generationId} />
    </div>
  );
}
