import { campusMedia, campusPhotosBundled, mediaForPlace } from "./data/campusMedia.js?v=10";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const fadeDuration = 300;
const questionScenes = new Map();

function makeImage(className, alt = "") {
  const image = document.createElement("img");
  image.className = className;
  image.alt = alt;
  image.decoding = "async";
  return image;
}

export function campusBadge(media) {
  const image = makeImage("campus-badge");
  image.dataset.badge = media.badge;
  image.addEventListener("error", () => {
    const initials = document.createElement("span");
    initials.className = "campus-badge campus-badge-initials";
    initials.dataset.badge = media.badge;
    initials.setAttribute("aria-hidden", "true");
    initials.style.setProperty("--campus-color", media.primaryColor);
    initials.textContent = media.initials;
    image.replaceWith(initials);
  }, { once: true });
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
  const source = variant === "comparison" ? document.createElement("a") : null;
  if (source) {
    source.className = "campus-photo-source";
    source.textContent = "View campus photo on Wikimedia";
    source.target = "_blank";
    source.rel = "noopener";
    labels.append(source);
  }
  caption.append(labels);
  scene.append(layers, caption);
  panel.prepend(scene);

  let current;
  let featuredMedia;
  let pending;
  let previous;

  function clearPhoto() {
    scene.classList.remove("campus-scene-has-photo");
    current = pending = previous = undefined;
    layers.replaceChildren();
  }

  function showPhoto(image) {
    previous?.remove();
    previous = current;
    current = image;
    layers.append(image);
    scene.classList.add("campus-scene-has-photo");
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
      featuredMedia = undefined;
      clearPhoto();
      caption.hidden = scene.hidden = true;
      return;
    }
    scene.hidden = caption.hidden = false;
    name.textContent = title ?? media.label;
    detail.textContent = subtitle ?? "";
    detail.hidden = !subtitle;
    if (source) source.href = media.photoCredit.source;
    scene.style.setProperty("--campus-color", media.primaryColor);
    const badge = caption.querySelector("[data-badge]");
    if (badge?.dataset.badge !== media.badge) {
      badge?.remove();
      caption.prepend(campusBadge(media));
    }
    if (!campusPhotosBundled || featuredMedia === media) return;
    featuredMedia = media;
    if (current) current.alt = "";

    const image = makeImage("campus-photo", media.alt);
    pending = image;
    image.src = media.campusPhoto;
    image.decode().then(() => {
      if (pending !== image) return;
      pending = undefined;
      showPhoto(image);
    }, () => {
      if (pending === image) clearPhoto();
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
