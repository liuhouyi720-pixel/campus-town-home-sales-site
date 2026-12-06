import { campusMedia, campusPhotosBundled, mediaForPlace } from "./data/campusMedia.js";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const fadeDuration = 300;
const questionScenes = new Map();

function makeImage(className, alt = "") {
  const image = document.createElement("img");
  image.className = className;
  image.alt = alt;
  image.decoding = "async";
  image.addEventListener("error", () => { image.hidden = true; });
  return image;
}

export function campusBadge(media) {
  const image = makeImage("campus-badge");
  image.src = media.badge;
  return image;
}

export function createCampusScene(panel, variant) {
  const scene = document.createElement("div");
  scene.className = `campus-scene campus-scene-${variant}`;
  const layers = document.createElement("div");
  layers.className = "campus-photo-layers";
  const caption = document.createElement("div");
  caption.className = "campus-scene-caption";
  caption.hidden = true;
  const labels = document.createElement("span");
  const name = document.createElement("strong");
  const detail = document.createElement("small");
  labels.append(name, detail);
  caption.append(labels);
  scene.append(layers, caption);
  panel.prepend(scene);

  let current;
  let currentMedia;
  let pending;
  let previous;

  function showPhoto(image, media) {
    previous?.remove();
    previous = current;
    current = image;
    currentMedia = media;
    layers.append(image);
    const fading = previous;
    if (fading && !reducedMotion.matches) {
      fading.alt = "";
      image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fadeDuration, easing: "ease-out" })
        .finished.then(() => fading.remove(), () => fading.remove());
    } else {
      fading?.remove();
    }
  }

  return (place, title, subtitle) => {
    const media = mediaForPlace(place);
    // Leaving an exploratory query empty clears the featured campus.
    if (!media) {
      pending = current = currentMedia = previous = undefined;
      layers.replaceChildren();
      caption.hidden = scene.hidden = true;
      return;
    }
    scene.hidden = caption.hidden = false;
    name.textContent = title ?? media.label;
    detail.textContent = subtitle ?? "";
    detail.hidden = !subtitle;
    scene.style.setProperty("--campus-color", media.primaryColor);
    const badge = caption.querySelector("img");
    if (badge?.src !== media.badge) {
      badge?.remove();
      caption.prepend(campusBadge(media));
    }
    if (!campusPhotosBundled) return;
    if (currentMedia === media) {
      pending = undefined;
      return;
    }
    if (pending?.media === media) return;

    const image = makeImage("campus-photo", media.alt);
    if (!current) image.loading = "lazy";
    image.src = media.campusPhoto;
    if (!current) {
      showPhoto(image, media);
      return;
    }

    pending = { media, image };
    image.decode().then(() => {
      if (pending?.image !== image) return;
      pending = undefined;
      showPhoto(image, media);
    }, () => {
      if (pending?.image !== image) return;
      pending = undefined;
      showPhoto(image, media);
    });
  };
}

export function updateQuestionCampus(number, place) {
  if (!questionScenes.has(number)) {
    const question = document.getElementById(`q${number}`);
    const header = document.createElement("div");
    header.className = "campus-question-header";
    while (question.firstElementChild && !question.firstElementChild.matches("figure")) {
      header.append(question.firstElementChild);
    }
    question.prepend(header);
    questionScenes.set(number, createCampusScene(header, "question"));
  }
  questionScenes.get(number)(place);
}

export function showCampusCredits(list) {
  if (!campusPhotosBundled) return;
  list.closest("details").hidden = false;
  for (const [campus, { photoCredit }] of campusMedia) {
    const item = document.createElement("li");
    const source = document.createElement("a");
    source.href = photoCredit.source;
    source.textContent = campus;
    item.append(source, ` — ${photoCredit.author}, `);
    if (photoCredit.licenseUrl) {
      const license = document.createElement("a");
      license.href = photoCredit.licenseUrl;
      license.textContent = photoCredit.license;
      item.append(license);
    } else {
      item.append(photoCredit.license);
    }
    list.append(item);
  }
}
