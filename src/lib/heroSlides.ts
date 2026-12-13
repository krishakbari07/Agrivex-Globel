import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import categories from '../data/categories.json';

import cattleFeedCover from '../assets/images/category_cattle_feed.webp';
import pulsesCover from '../assets/images/category_pulses.webp';
import vegetablesCover from '../assets/images/category_vegetables.webp';
import fruitsCover from '../assets/images/category_fruits.webp';
import oilseedsCover from '../assets/images/hero_sesame.webp';
import spicesCover from '../assets/images/hero_spices.webp';

export const coverImageMap: Record<string, ImageMetadata> = {
  pulses: pulsesCover,
  vegetables: vegetablesCover,
  fruits: fruitsCover,
  oilseeds: oilseedsCover,
  spices: spicesCover,
  'cattle-feed': cattleFeedCover,
};

const heroQuotes: Record<string, string> = {
  pulses: '"Naturally Sourced, Carefully Selected"',
  vegetables: '"Fresh Produce from Trusted Agricultural Sources"',
  fruits: '"Naturally Fresh, Globally Connected"',
  oilseeds: '"Quality Oilseeds for International Markets"',
  spices: '"Authentic Flavours from Indian Agriculture"',
  'cattle-feed': '"Quality Feed for Better Livestock Nutrition"',
};

export async function getHeroSlides() {
  return Promise.all(
    categories.map(async (cat, idx) => {
      const asset = coverImageMap[cat.slug] || pulsesCover;
      const maxWidth = Math.min(1200, asset.width || 960);
      const midWidth = Math.min(800, maxWidth);

      const [avif480, avifMid, avifMax, webp480, webpMid, webpMax] = await Promise.all([
        getImage({ src: asset, width: 480, format: 'avif', quality: 58 }),
        getImage({ src: asset, width: midWidth, format: 'avif', quality: 60 }),
        getImage({ src: asset, width: maxWidth, format: 'avif', quality: 62 }),
        getImage({ src: asset, width: 480, format: 'webp', quality: 70 }),
        getImage({ src: asset, width: midWidth, format: 'webp', quality: 72 }),
        getImage({ src: asset, width: maxWidth, format: 'webp', quality: 74 }),
      ]);

      const avifSrcset =
        maxWidth > midWidth
          ? `${avif480.src} 480w, ${avifMid.src} ${midWidth}w, ${avifMax.src} ${maxWidth}w`
          : `${avif480.src} 480w, ${avifMax.src} ${maxWidth}w`;

      const webpSrcset =
        maxWidth > midWidth
          ? `${webp480.src} 480w, ${webpMid.src} ${midWidth}w, ${webpMax.src} ${maxWidth}w`
          : `${webp480.src} 480w, ${webpMax.src} ${maxWidth}w`;

      return {
        index: idx,
        slug: cat.slug,
        name: cat.name,
        quote: heroQuotes[cat.slug] || cat.tagline,
        avifSrcset,
        webpSrcset,
        fallbackSrc: webpMax.src,
        width: webpMax.attributes.width,
        height: webpMax.attributes.height,
      };
    })
  );
}
