import { lazy, Suspense, useState } from "react";
import "./project-description.css";

const ProjectDescriptionContent = lazy(
  () => import("./ProjectDescriptionContent"),
);

export default function ProjectDescription() {
  const [open, setOpen] = useState(false);

  return (
    <div className="project-description">
      <details
        className="wrap"
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary>프로젝트 설명</summary>
        {open && (
          <Suspense
            fallback={
              <p className="intro" role="status">
                설명을 불러오는 중입니다.
              </p>
            }
          >
            <ProjectDescriptionContent />
          </Suspense>
        )}
      </details>
    </div>
  );
}
