import { TamaguiProvider, YStack } from "tamagui";
import { component, space, type ComponentName, type SignatureName } from "@lmthing/ui/catalog";
import { config } from "../index";
import { Screens } from "./Screens";
import { Runtime } from "./Runtime";
import { Controls } from "./Controls";
import { MotionPreview } from "./Motion";
import { MotionLab } from "./MotionLab";
import { ThemeReference } from "./ThemeReference";
import { TrialLook } from "./TrialLook";
import { ModelLook } from "./ModelLook";
import { ArtStyles } from "./ArtStyles";
import { NavigationShell } from "./NavigationShell";
import { ScreenShellGallery } from "./ScreenShellGallery";
import { DrawerGallery } from "./DrawerGallery";
import { SignatureHomes } from "./SignatureHomes";
import { ComponentTitle, Overview, SharedVariants, VariantGrid } from "./overview";
import { FlowGallery, FlowLook } from "./flows";
import { NotificationGallery, SurfaceGallery } from "./surfaces";

const query = new URLSearchParams(globalThis.location?.search ?? "");
const only = query.get("c");
const width = Number(query.get("w")) || 0;
const mode = query.get("mode");

export function Gallery() {
  if (query.has("model"))
    return (
      <ModelLook
        pack={query.get("model")!}
        width={width || component.Gallery.flowWidth}
        modes={query.getAll("mode")}
        uses={query.get("uses")}
      />
    );
  if (query.has("trial"))
    return (
      <TrialLook
        width={width || component.Gallery.flowWidth}
        presets={query.getAll("preset")}
        modes={query.getAll("mode")}
        density={query.get("density")}
      />
    );
  if (only === "KitDrawer")
    return (
      <DrawerGallery
        width={width || component.Gallery.flowWidth}
        mode={mode === "dark" ? "dark" : "light"}
        only={query.get("case")}
      />
    );
  if (query.has("art-styles"))
    return <ArtStyles name={query.get("art-styles")} preview={query.has("art-preview")} />;
  if (query.has("surfaces")) return <SurfaceGallery reduced={query.get("surfaces") === "reduced"} />;
  if (only === "Notifications") return <NotificationGallery width={width || component.Gallery.flowWidth} />;
  if (query.has("flows")) return <FlowGallery id={query.get("flows")!} />;
  if (only === "SignatureHomes") return <SignatureHomes />;
  if (only === "FlowBlueprints" && width) return <FlowLook width={width} />;
  if (only === "ScreenShell")
    return (
      <ScreenShellGallery
        width={width || component.Gallery.flowWidth}
        {...(mode === "light" || mode === "dark" ? { mode } : {})}
        presetIds={query.getAll("preset")}
      />
    );
  if (query.has("nav-shell")) return <NavigationShell start={query.get("nav-shell") ?? ""} />;
  if (query.has("theme-reference"))
    return <ThemeReference mode={mode === "dark" ? "dark" : "light"} screenId={query.get("screen")} />;
  if (query.has("motion")) return <MotionPreview name={query.get("motion") as SignatureName} />;
  if (query.has("motion-lab")) return <MotionLab lively={query.get("motion-lab") === "lively"} />;
  if (query.has("controls")) return <Controls kind={query.get("controls") ?? "form"} query={query} />;
  if (query.has("runtime")) return <Runtime />;
  if (only && query.has("variant-sheet")) {
    return (
      <TamaguiProvider config={config} defaultTheme="kit_calm_light_moss">
        <SharedVariants id={only as ComponentName} sheet />
      </TamaguiProvider>
    );
  }
  if (only && width) {
    return (
      <Screens
        id={only as ComponentName}
        width={width}
        mode={mode === "dark" ? "dark" : "light"}
        presetIds={query.getAll("preset")}
        omitHidden={query.has("omit-hidden")}
      />
    );
  }
  return (
    <TamaguiProvider config={config} defaultTheme="kit_calm_light_moss">
      {only ? (
        <YStack padding={space.xl} gap={space.lg} alignSelf="center" maxWidth={component.Gallery.maxWidth}>
          <ComponentTitle id={only as ComponentName} />
          <SharedVariants id={only as ComponentName} />
          <VariantGrid id={only as ComponentName} preset={query.get("preset")} mode={mode} />
        </YStack>
      ) : (
        <Overview />
      )}
    </TamaguiProvider>
  );
}
