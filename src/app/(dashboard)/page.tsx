import { protectServer } from "@/features/auth/utils";

import { Banner } from "./banner";
import { DesignGrid } from "./design-grid";
import { ProjectsSection } from "./projects-section";
import { TemplatesSection } from "./templates-section";

export default async function Home() {
  await protectServer();

  return (
    <div className="flex flex-col space-y-8 max-w-screen-xl mx-auto pb-12">
      <Banner />
      <div id="design-grid-section">
        <DesignGrid />
      </div>
      <TemplatesSection />
      <ProjectsSection />
    </div>
  );
};

