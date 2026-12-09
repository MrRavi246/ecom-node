export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://pureera.co.in/#organization",
  name: "Pure Era Natural Products LLP",
  alternateName: ["Pure Era", "Pure Era Spices", "PureEra"],
  url: "https://pureera.co.in/",
  logo: {
    "@type": "ImageObject",
    "@id": "https://pureera.co.in/#logo",
    url: "https://pureera.co.in/assets/images/logo/Pure%20Era.webp",
    caption: "Pure Era - Pure & Natural Spices and Seasonings",
  },
  image: "https://pureera.co.in/assets/images/logo/Pure%20Era.webp",
  description:
    "Pure Era brings 100% natural, farm-fresh seasonings, herbs, dehydrated vegetables, and spices crafted with zero artificial colors, zero preservatives, and no MSG.",
  email: "care@pureera.co.in",
  telephone: "+91-94848-88828",
  address: {
    "@type": "PostalAddress",
    streetAddress: "New Shubhash B, Kothariya Main Road",
    addressLocality: "Rajkot",
    addressRegion: "Gujarat",
    postalCode: "360002",
    addressCountry: "IN",
  },
  founder: [
    { "@type": "Person", name: "Zenith Radadiya", jobTitle: "CEO" },
    { "@type": "Person", name: "Diveyesh Borad", jobTitle: "CMO" },
    { "@type": "Person", name: "Harshil Shiroya", jobTitle: "COO" },
  ],
  knowsAbout: [
    "Spices",
    "Culinary Seasonings",
    "Dehydrated Vegetables",
    "Natural Herbs",
    "Clean Label Food",
  ],
};
