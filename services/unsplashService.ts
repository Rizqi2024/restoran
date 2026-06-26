export type UnsplashImage = {
  image_url: string;
  image_thumb_url: string;
  image_alt: string;
  image_credit: string;
  unsplash_photo_id: string;
};

type UnsplashPhotoResponse = {
  id: string;
  alt_description?: string | null;
  description?: string | null;
  urls: {
    raw: string;
    regular: string;
    small: string;
  };
  user?: {
    name?: string;
  };
};

const UNSPLASH_ENDPOINT = "https://api.unsplash.com/photos/random";

export async function fetchFoodPhotoFromUnsplash(query: string) {
  const accessKey = process.env.EXPO_PUBLIC_UNSPLASH_ACCESS_KEY;

  if (!accessKey) {
    throw new Error(
      "EXPO_PUBLIC_UNSPLASH_ACCESS_KEY belum diatur. Tambahkan access key Unsplash di .env."
    );
  }

  const params = new URLSearchParams({
    query: `${query} restaurant food`,
    orientation: "landscape",
    content_filter: "high",
  });

  const response = await fetch(`${UNSPLASH_ENDPOINT}?${params.toString()}`, {
    headers: {
      "Accept-Version": "v1",
      Authorization: `Client-ID ${accessKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Unsplash gagal merespons (${response.status}).`);
  }

  const photo = (await response.json()) as UnsplashPhotoResponse;
  const imageUrl = resizeUnsplashImage(photo.urls.raw || photo.urls.regular, 900, 620);
  const thumbUrl = resizeUnsplashImage(photo.urls.raw || photo.urls.small, 240, 180);

  return {
    image_url: imageUrl,
    image_thumb_url: thumbUrl,
    image_alt: photo.alt_description || photo.description || query,
    image_credit: photo.user?.name ? `Unsplash / ${photo.user.name}` : "Unsplash",
    unsplash_photo_id: photo.id,
  } satisfies UnsplashImage;
}

function resizeUnsplashImage(rawUrl: string, width: number, height: number) {
  const separator = rawUrl.includes("?") ? "&" : "?";
  return `${rawUrl}${separator}auto=format&fit=crop&w=${width}&h=${height}&q=82`;
}
