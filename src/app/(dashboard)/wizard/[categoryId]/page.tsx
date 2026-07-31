import { protectServer } from "@/features/auth/utils";
import { WizardClient } from "@/features/wizard/components/wizard-client";

interface WizardPageProps {
  params: {
    categoryId: string;
  };
}

export default async function WizardPage({ params }: WizardPageProps) {
  await protectServer();

  return (
    <div className="max-w-screen-md mx-auto py-8 px-4">
      <WizardClient idOrSlug={params.categoryId} />
    </div>
  );
}
