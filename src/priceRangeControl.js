import { formatPrice, MAX_SALE_PRICE, MIN_SALE_PRICE } from "./dataRules.js?v=3";

export function setupPriceRangeControl(control, onRangeChange) {
  const minInput = control.querySelector("#q8-min-price");
  const maxInput = control.querySelector("#q8-max-price");
  const minThumb = control.querySelector("#q8-min-thumb");
  const maxThumb = control.querySelector("#q8-max-thumb");
  const slider = control.querySelector(".price-range-slider");
  const error = control.querySelector("#q8-range-error");
  const domain = MAX_SALE_PRICE - MIN_SALE_PRICE;
  let minPrice;
  let maxPrice;

  for (const input of [minInput, maxInput, minThumb, maxThumb]) {
    input.min = MIN_SALE_PRICE;
    input.max = MAX_SALE_PRICE;
  }
  control.querySelector("#q8-range-floor").textContent = formatPrice(MIN_SALE_PRICE);
  control.querySelector("#q8-range-ceiling").textContent = formatPrice(MAX_SALE_PRICE);

  function applyRange(minimum, maximum) {
    const changed = minimum !== minPrice || maximum !== maxPrice;
    minPrice = minimum;
    maxPrice = maximum;

    for (const [input, value] of [[minInput, minPrice], [maxInput, maxPrice], [minThumb, minPrice], [maxThumb, maxPrice]]) {
      if (input.valueAsNumber !== value) input.value = value;
      input.removeAttribute("aria-invalid");
    }
    minThumb.setAttribute("aria-valuetext", formatPrice(minPrice));
    maxThumb.setAttribute("aria-valuetext", formatPrice(maxPrice));
    minThumb.setAttribute("aria-valuemax", maxPrice);
    maxThumb.setAttribute("aria-valuemin", minPrice);

    const left = (minPrice - MIN_SALE_PRICE) / domain * 100;
    const right = (maxPrice - MIN_SALE_PRICE) / domain * 100;
    slider.style.setProperty("--range-start", `${left}%`);
    slider.style.setProperty("--range-end", `${right}%`);
    slider.classList.toggle("thumbs-overlap", right - left < 8);
    error.hidden = true;

    if (changed) onRangeChange(minPrice, maxPrice);
  }

  function updateFromInputs() {
    const minimum = minInput.valueAsNumber;
    const maximum = maxInput.valueAsNumber;
    const validMinimum = minInput.value !== "" && minInput.validity.valid;
    const validMaximum = maxInput.value !== "" && maxInput.validity.valid;
    const crossed = validMinimum && validMaximum && minimum > maximum;
    if (validMinimum && validMaximum && !crossed) {
      applyRange(minimum, maximum);
      return;
    }

    minInput.setAttribute("aria-invalid", String(!validMinimum || crossed));
    maxInput.setAttribute("aria-invalid", String(!validMaximum || crossed));
    error.textContent = crossed
      ? "The minimum price must be at or below the maximum. The chart still shows the last valid range."
      : `Enter whole-dollar prices from ${formatPrice(MIN_SALE_PRICE)} to ${formatPrice(MAX_SALE_PRICE)}. The chart still shows the last valid range.`;
    error.hidden = false;
  }

  for (const input of [minInput, maxInput]) {
    input.addEventListener("input", updateFromInputs);
    input.addEventListener("blur", () => {
      if (!error.hidden) applyRange(minPrice, maxPrice);
    });
  }
  minThumb.addEventListener("input", () => applyRange(Math.min(minThumb.valueAsNumber, maxPrice), maxPrice));
  maxThumb.addEventListener("input", () => applyRange(minPrice, Math.max(maxThumb.valueAsNumber, minPrice)));
  applyRange(200_000, 500_000);
  control.disabled = false;
}
