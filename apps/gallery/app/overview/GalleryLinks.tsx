import { Text } from "tamagui";

export function GalleryLinks() {
  return (
    <>
      <Text tag="a" href="?nav-shell" color="$accent" fontSize="$label">
        Navigation shell
      </Text>
      <Text tag="a" href="?motion-lab=lively" color="$accent" fontSize="$label">
        Motion lab
      </Text>
      <Text tag="a" href="?flows" color="$accent" fontSize="$label">
        Flow blueprints
      </Text>
      <Text tag="a" href="?c=SignatureHomes" color="$accent" fontSize="$label">
        Signature homes
      </Text>
      <Text tag="a" href="?art-styles" color="$accent" fontSize="$label">
        Art styles
      </Text>
      <Text tag="a" href="?surfaces" color="$accent" fontSize="$label">
        Outside surfaces
      </Text>
      <Text tag="a" href="?c=Notifications" color="$accent" fontSize="$label">
        Notification surfaces
      </Text>
    </>
  );
}
