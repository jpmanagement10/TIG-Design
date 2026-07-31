import { SemanticValidator } from "@/features/editor/utils/semantic-validator";
import { ResolvedDesignTokens, TokenEngine } from "@/features/design-system/token-engine";
import { SemanticNodeDTO } from "@/features/editor/tree-service";
import { getRenderer, ComponentSlotData } from "@/core/components/component-registry";

export interface FabricCanvasJSON {
  version: string;
  objects: Array<Record<string, any>>;
  background?: string;
}

export class SemanticRenderer {
  /**
   * Converts a hierarchy of SemanticTreeNodes or a semantic layout JSON
   * into a fully qualified Fabric.js canvas JSON format with resolved tokens.
   */
  static renderTreeToFabricJSON(
    nodes: SemanticNodeDTO[] | Record<string, any>[],
    tokens: ResolvedDesignTokens,
    canvasWidth = 1440,
    canvasHeight = 2400
  ): FabricCanvasJSON {
    const fabricObjects: Array<Record<string, any>> = [];

    // Prepend standard clip workspace background rectangle wrapper
    const workspaceObject = {
      type: "rect",
      version: "5.3.0",
      originX: "left",
      originY: "top",
      left: 0,
      top: 0,
      width: canvasWidth,
      height: canvasHeight,
      fill: tokens.colors.background || "#ffffff",
      stroke: null,
      strokeWidth: 1,
      strokeDashArray: null,
      strokeLineCap: "butt",
      strokeDashOffset: 0,
      strokeLineJoin: "miter",
      strokeUniform: false,
      strokeMiterLimit: 4,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      flipX: false,
      flipY: false,
      opacity: 1,
      shadow: {
        color: "rgba(0,0,0,0.8)",
        blur: 5,
        offsetX: 0,
        offsetY: 0,
        affectStroke: false,
        nonScaling: false
      },
      visible: true,
      backgroundColor: "",
      fillRule: "nonzero",
      paintFirst: "fill",
      globalCompositeOperation: "source-over",
      skewX: 0,
      skewY: 0,
      rx: 0,
      ry: 0,
      name: "clip",
      selectable: false,
      hasControls: false
    };

    fabricObjects.push(workspaceObject);

    // Validate and auto-repair semantic nodes prior to layout compilation
    const validation = SemanticValidator.validateAndRepair(nodes, tokens, canvasWidth, canvasHeight);
    const list = validation.repairedTree;

    let currentTop = 60;
    const startX = (canvasWidth - 960) / 2;

    const SECTION_HEIGHTS: Record<string, number> = {
      NAVBAR: 85,
      HERO: 510,
      FEATURE_GRID: 470,
      PRICING: 540,
      TESTIMONIAL: 350,
      CTA: 310,
      FOOTER: 260,
    };

    for (const node of list) {
      const rawProps = (node as SemanticNodeDTO).semanticPropsJson || node;
      const resolvedProps = TokenEngine.applyTokensToSemanticProps(rawProps, tokens);
      const nodeType = (node as SemanticNodeDTO).nodeType || resolvedProps.type || resolvedProps.category || "SECTION";
      const nodeName = (node as SemanticNodeDTO).nodeName || resolvedProps.name || `Section-${fabricObjects.length}`;
      const typeKey = nodeType.toUpperCase();

      const renderer = getRenderer(typeKey);
      if (renderer) {
        // Extract slot text from node children if present
        let headlineText = resolvedProps.headline || resolvedProps.text || nodeName;
        let subheadlineText = resolvedProps.subheadline || "";
        let ctaText = resolvedProps.ctaLabel || resolvedProps.primaryCta || "";

        if (Array.isArray(resolvedProps.children)) {
          for (const c of resolvedProps.children) {
            const cType = (c.type || "").toUpperCase();
            if ((cType === "HEADING" || cType === "TEXT") && !headlineText) headlineText = c.text;
            else if (cType === "PARAGRAPH" || cType === "TEXT") subheadlineText = c.text;
            else if (cType === "BUTTON" && !ctaText) ctaText = c.text;
          }
        }

        const slotData: ComponentSlotData = {
          headline: headlineText,
          subheadline: subheadlineText,
          primaryCta: ctaText,
          secondaryCta: resolvedProps.secondaryCta || "📖 View Docs",
          badge: resolvedProps.badge || "✨ AI SPATIAL CANVAS",
        };

        const fabObjects = renderer({
          variant: resolvedProps.variant || "default",
          themeId: resolvedProps.themeId || "dark-slate",
          startX,
          startY: currentTop,
          data: slotData,
        });

        const jsonObjects = fabObjects.map((obj) => obj.toObject(["name", "selectable", "hasControls"]));
        fabricObjects.push(...jsonObjects);
        currentTop += SECTION_HEIGHTS[typeKey] || 500;
      } else {
        const sectionObjects = this.renderNodeToFabricObjects(
          { ...resolvedProps, type: nodeType, name: nodeName },
          tokens,
          0,
          currentTop,
          canvasWidth
        );

        fabricObjects.push(...sectionObjects.objects);
        currentTop += sectionObjects.height;
      }
    }

    return {
      version: "5.3.0",
      background: tokens.colors.background || "#ffffff",
      objects: fabricObjects,
    };
  }

  /**
   * Converts an individual semantic node structure into responsive Fabric object entries.
   */
  static renderNodeToFabricObjects(
    nodeProps: Record<string, any>,
    tokens: ResolvedDesignTokens,
    left: number,
    top: number,
    width: number
  ): { objects: Array<Record<string, any>>; height: number } {
    const objects: Array<Record<string, any>> = [];
    const type = (nodeProps.type || "CONTAINER").toUpperCase();
    const name = nodeProps.name || "Element";

    // Extract padding/height metrics
    const padVal = typeof nodeProps.padding === "string" ? parseInt(nodeProps.padding, 10) || 32 : 32;
    const bg = nodeProps.backgroundColor || nodeProps.bg || "transparent";

    if (type === "SECTION" || type === "CONTAINER") {
      const sectionHeight = typeof nodeProps.height === "number" ? nodeProps.height : 450;

      // Background rectangle for section
      if (bg && bg !== "transparent") {
        objects.push({
          type: "rect",
          version: "5.3.0",
          originX: "left",
          originY: "top",
          left,
          top,
          width,
          height: sectionHeight,
          fill: bg,
          rx: typeof nodeProps.radius === "string" ? parseInt(nodeProps.radius, 10) || 0 : 0,
          ry: typeof nodeProps.radius === "string" ? parseInt(nodeProps.radius, 10) || 0 : 0,
          selectable: true,
          hasControls: true,
          name: `${name}-bg`,
        });
      }

      // Render children
      const children = Array.isArray(nodeProps.children) ? nodeProps.children : [];
      let childTop = top + padVal;
      const childLeft = left + padVal;
      const childWidth = width - padVal * 2;
      const gap = typeof nodeProps.gap === "string" ? parseInt(nodeProps.gap, 10) || 20 : typeof nodeProps.gap === "number" ? nodeProps.gap : 20;

      for (const child of children) {
        const resolvedChild = TokenEngine.applyTokensToSemanticProps(child, tokens);
        const childType = (resolvedChild.type || "TEXT").toUpperCase();

        if (childType === "TEXT" || childType === "HEADING" || childType === "PARAGRAPH") {
          const fontSize = typeof resolvedChild.fontSize === "number" ? resolvedChild.fontSize : childType === "HEADING" ? 40 : 18;
          const fontColor = resolvedChild.color || resolvedChild.fill || (bg === tokens.colors.secondary || bg === tokens.colors.primary ? "#ffffff" : tokens.colors.text);
          const fontFamily = resolvedChild.fontFamily || (fontSize > 24 ? tokens.typography.heading : tokens.typography.body);

          objects.push({
            type: "textbox",
            version: "5.3.0",
            originX: "left",
            originY: "top",
            left: childLeft,
            top: childTop,
            width: childWidth,
            text: resolvedChild.text || "Semantic Text Element",
            fontSize,
            fontFamily,
            fontWeight: resolvedChild.fontWeight || (fontSize > 24 ? 700 : 400),
            fill: fontColor,
            textAlign: resolvedChild.textAlign || "left",
            selectable: true,
            hasControls: true,
            name: resolvedChild.name || `text-${objects.length}`,
          });

          childTop += fontSize * 1.5 + gap;
        } else if (childType === "BUTTON") {
          const btnWidth = typeof resolvedChild.width === "number" ? resolvedChild.width : 220;
          const btnHeight = typeof resolvedChild.height === "number" ? resolvedChild.height : 56;
          const btnBg = resolvedChild.backgroundColor || resolvedChild.bg || tokens.colors.primary;
          const btnColor = resolvedChild.color || "#ffffff";
          const rx = typeof resolvedChild.radius === "string" ? parseInt(resolvedChild.radius, 10) || 8 : 8;

          objects.push({
            type: "rect",
            version: "5.3.0",
            originX: "left",
            originY: "top",
            left: childLeft,
            top: childTop,
            width: btnWidth,
            height: btnHeight,
            fill: btnBg,
            rx,
            ry: rx,
            selectable: true,
            hasControls: true,
            name: `${resolvedChild.name || "Button"}-box`,
          });

          objects.push({
            type: "textbox",
            version: "5.3.0",
            originX: "center",
            originY: "center",
            left: childLeft + btnWidth / 2,
            top: childTop + btnHeight / 2,
            width: btnWidth,
            text: resolvedChild.text || "Click Here",
            fontSize: 16,
            fontFamily: tokens.typography.heading,
            fontWeight: 600,
            fill: btnColor,
            textAlign: "center",
            selectable: false,
            name: `${resolvedChild.name || "Button"}-label`,
          });

          childTop += btnHeight + gap;
        } else if (childType === "IMAGE") {
          const imgWidth = typeof resolvedChild.width === "number" ? resolvedChild.width : childWidth;
          const imgHeight = typeof resolvedChild.height === "number" ? resolvedChild.height : 320;

          objects.push({
            type: "rect",
            version: "5.3.0",
            originX: "left",
            originY: "top",
            left: childLeft,
            top: childTop,
            width: imgWidth,
            height: imgHeight,
            fill: "#e2e8f0",
            rx: 12,
            ry: 12,
            selectable: true,
            hasControls: true,
            name: resolvedChild.name || `image-${objects.length}`,
          });

          childTop += imgHeight + gap;
        } else if (childType === "CONTAINER") {
          const subRes = this.renderNodeToFabricObjects(resolvedChild, tokens, childLeft, childTop, childWidth);
          objects.push(...subRes.objects);
          childTop += subRes.height + gap;
        }
      }

      return { objects, height: Math.max(sectionHeight, childTop - top + padVal) };
    }

    return { objects, height: 100 };
  }
}
