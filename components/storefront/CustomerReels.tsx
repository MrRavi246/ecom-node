import { getImageProps } from "next/image";
import { getCustomerReels } from "@/lib/storefront";
import { assetPath, storefrontImagePath } from "@/lib/storefront-images";
import { CustomerReelsClient, type ReelCardItem } from "./CustomerReelsClient";

export async function CustomerReels() {
  const reels = await getCustomerReels();
  if (!reels.length) return null;

  const items: ReelCardItem[] = reels.map((reel) => {
    const posterSrc = getImageProps({
      src: assetPath(reel.poster),
      alt: `${reel.creator} talks about ${reel.name}`,
      width: 560,
      height: 1000,
      quality: 75,
    }).props.src;

    return {
      id: reel.id,
      productId: reel.productId,
      creator: reel.creator,
      tag: reel.tag,
      name: reel.name,
      price: reel.price,
      originalPrice: reel.originalPrice,
      imageSrc: storefrontImagePath(reel.image),
      posterSrc,
      loopVideoSrc: assetPath(reel.loopVideo),
      fullVideoSrc: assetPath(reel.fullVideo),
    };
  });

  return (
    <section className="customer-reels-section" id="customer-reels">
      <div className="reels-header">
        <span className="reels-subtitle">Loved by Customers</span>
        <h2 className="reels-title">What Spice Lovers Say About Pure Era</h2>
      </div>
      <CustomerReelsClient reels={items} />
    </section>
  );
}
