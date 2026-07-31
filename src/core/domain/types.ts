/**
 * Primary identity block in the platform's Object Graph.
 */
export interface Entity {
  readonly id: string;
  readonly type: string; // e.g., 'Page', 'Section', 'Container', 'Component', 'Text', 'Image', 'Button'
  readonly parentId: string | null;
  readonly childrenIds: string[];
  readonly components: ComponentBag;
}

/**
 * ECS container carrying visual parameters, accessibility cues, and structural layout policies.
 */
export interface ComponentBag {
  layout?: LayoutComponent;
  style?: StyleComponent;
  content?: ContentComponent;
  interaction?: InteractionComponent;
  animation?: AnimationComponent;
  responsive?: ResponsiveComponent;
  accessibility?: AccessibilityComponent;
  metadata?: MetadataComponent;
}

export interface LayoutComponent {
  readonly positionMode: "relative" | "absolute" | "fixed" | "sticky";
  readonly strategy: "flex" | "grid" | "none";
  readonly alignment?: string;
  readonly distribution?: string;
  readonly spacingMd?: string; // resolved via token or string pixel value
  readonly sizingWidth?: string;
  readonly sizingHeight?: string;
  readonly constraintsJson?: string;
}

export interface StyleComponent {
  readonly fillColorToken?: string; // color.primary.500 etc
  readonly borderColorToken?: string;
  readonly borderWidthPx?: number;
  readonly borderRadiusToken?: string;
  readonly opacity?: number;
  readonly boxShadowToken?: string;
  readonly typographyToken?: string; // typography.heading.lg etc
}

export interface ContentComponent {
  readonly textContent?: string;
  readonly richTextMarkdown?: string;
  readonly imageUrl?: string;
  readonly imageFocalX?: number;
  readonly imageFocalY?: number;
  readonly videoUrl?: string;
  readonly iconName?: string;
  readonly linkUrl?: string;
  readonly localizationKey?: string;
}

export interface InteractionComponent {
  readonly hoverTriggerCommand?: string;
  readonly clickTriggerCommand?: string;
  readonly keyBindingShortcuts?: string[];
}

export interface AnimationComponent {
  readonly entrancePreset?: string;
  readonly exitPreset?: string;
  readonly transitionDurationMs?: number;
}

export interface ResponsiveComponent {
  readonly hideOnMobile?: boolean;
  readonly stackOnMobile?: boolean;
  readonly fontSizeScaleMobile?: number;
}

export interface AccessibilityComponent {
  readonly role: string; // button, landmark, main, heading, banner etc
  readonly ariaLabel?: string;
  readonly focusable: boolean;
  readonly keyboardTabIndex: number;
}

export interface MetadataComponent {
  readonly createdAt: Date;
  readonly lastModified: Date;
  readonly version: number;
  readonly authorId: string;
  readonly provenanceJson?: string; // AI models trace metadata
}

/**
 * Canonical DesignJSON structure detailing the full project configuration, component tree, and theme rules.
 */
export interface DesignJSON {
  readonly schemaVersion: string;
  readonly projectId: string;
  readonly workspaceId: string;
  readonly name: string;
  readonly metadata: {
    readonly description?: string;
    readonly category?: string;
    readonly authorId: string;
    readonly createdAt: Date;
  };
  readonly activeThemeId: string;
  readonly themes: Record<string, IThemeDefinition>;
  readonly tokens: Record<string, string>; // Primitive token mappings
  readonly entities: Record<string, Entity>; // Flattened ECS entity pool
  readonly rootEntityId: string; // Entry node for layout graphs
}

export interface IThemeDefinition {
  readonly id: string;
  readonly name: string;
  readonly palette: Record<string, string>;
  readonly typography: Record<string, string>;
}
