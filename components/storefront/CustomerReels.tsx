import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { getCustomerReels } from "@/lib/storefront";
import { assetPath, storefrontImagePath } from "@/lib/storefront-images";

export async function CustomerReels() {
  const reels = await getCustomerReels();
  if (!reels.length) return null;

  return (
    <section className="customer-reels-section" id="customer-reels">
      <div className="reels-header">
        <span className="reels-subtitle">Loved by Customers</span>
        <h2 className="reels-title">What Spice Lovers Say About Pure Era</h2>
      </div>
      <div className="reels-track-container">
        <div className="reels-track">
          {reels.map((reel) => {
            const videoLabel = `${reel.creator} talks about ${reel.name}`;
            const poster = getImageProps({
              src: assetPath(reel.poster),
              alt: videoLabel,
              width: 560,
              height: 1000,
              quality: 75,
            }).props.src;
            return (
              <article className="reel-card" key={reel.id}>
                <div className="reel-media">
                  <video
                    src={assetPath(reel.loopVideo)}
                    poster={poster}
                    controls
                    playsInline
                    preload="none"
                    width={280}
                    height={500}
                    aria-label={videoLabel}
                  />
                </div>
                <div className="reel-product-pill">
                  <Image
                    src={storefrontImagePath(reel.image)}
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                  />
                  <div className="reel-prod-info">
                    <h3 className="reel-prod-title">{reel.name}</h3>
                    <p>
                      ₹{reel.price.toFixed(2)}
                      {reel.originalPrice > reel.price && (
                        <del> ₹{reel.originalPrice.toFixed(2)}</del>
                      )}
                    </p>
                  </div>
                </div>
                <p className="reel-creator">
                  {reel.creator} · {reel.tag}
                </p>
                <Link href={`/product/${reel.productId}`}>Shop this product</Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

