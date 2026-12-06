const imageRoot = new URL("../../public/images/", import.meta.url);
const commons = "https://commons.wikimedia.org/wiki/File:";

function media(slug, label, initials, primaryColor, city, alternateCities, alt, file, author, license) {
  const [version] = license.match(/\d+\.\d+/) ?? [];
  const licenseUrl = license.startsWith("CC BY")
    ? `https://creativecommons.org/licenses/${license.includes("BY-SA") ? "by-sa" : "by"}/${version}/`
    : license.startsWith("CC0") ? "https://creativecommons.org/publicdomain/zero/1.0/" : null;
  return {
    label, initials, primaryColor, city, cities: [city, ...alternateCities], alt,
    campusPhoto: new URL(`campuses/${slug}.webp`, imageRoot).href,
    badge: new URL(`badges/${slug}.svg?v=10`, imageRoot).href,
    photoCredit: { author, license, licenseUrl, source: commons + encodeURIComponent(file.replaceAll(" ", "_")) }
  };
}

// Enable photo requests once all eleven licensed image files are bundled.
export const campusPhotosBundled = false;

// The registry uses the exact university and city-state keys recorded in the CSV.
export const campusMedia = new Map([
  ["Purdue University", media("purdue", "Purdue", "PU", "#CFB991", "West Lafayette, IN", ["Lafayette, IN"],
    "Engineering Mall Fountain at Purdue University", "Purdue Egrfountain jc.jpg", "Geek404", "CC BY-SA 3.0")],
  ["The Pennsylvania State University", media("penn-state", "Penn State", "PSU", "#001E44", "State College, PA", [],
    "Penn State’s Old Main and its lawn", "Old Main at Pennsylvania State University from Old Main Lawn.jpeg", "Dough4872", "CC BY-SA 4.0")],
  ["The University of Iowa", media("iowa", "University of Iowa", "UI", "#FFCD00", "Iowa City, IA", [],
    "The Old Capitol and Macbride Hall on the University of Iowa Pentacrest", "University of Iowa Old Capitol.jpg", "Phil Roeder", "CC BY 2.0")],
  ["The University of North Carolina at Chapel Hill", media("unc", "UNC–Chapel Hill", "UNC", "#4B9CD3", "Chapel Hill, NC", ["Carrboro, NC", "Pittsboro, NC"],
    "UNC’s Old Well in front of South Building", "UNC Chapel Hill Old Well Facing South Building.jpg", "Jack a lanier", "CC BY-SA 4.0")],
  ["University of California, Davis", media("uc-davis", "UC Davis", "UCD", "#022851", "Davis, CA", [],
    "Peter J. Shields Library at UC Davis", "UC Davis Shields Library.jpg", "Vsb", "CC BY-SA 3.0")],
  ["University of Florida", media("florida", "University of Florida", "UF", "#0021A5", "Gainesville, FL", ["Newberry, FL"],
    "Century Tower on the University of Florida campus", "Century Tower (University of Florida).jpg", "Kate Haskell", "CC BY 2.0")],
  ["University of Georgia", media("georgia", "University of Georgia", "UGA", "#BA0C2F", "Athens, GA", [],
    "The historic North Campus of the University of Georgia", "UGA North Campus.jpg", "Coxonian", "CC0 1.0")],
  ["University of Illinois Urbana-Champaign", media("illinois", "University of Illinois", "UIUC", "#FF5F05", "Urbana, IL", ["Champaign, IL", "Savoy, IL"],
    "Foellinger Auditorium viewed from the University of Illinois Main Quad", "Foellinger Auditorium University of Illinois at Urbana-Champaign from mid-quad.jpg", "Beyond My Ken", "CC BY-SA 4.0")],
  ["University of Michigan", media("michigan", "University of Michigan", "UM", "#00274C", "Ann Arbor, MI", [],
    "The courtyard and stone buildings of the University of Michigan Law Quadrangle", "MichiganLawQuad.jpg", "John Ringwood", "Public domain")],
  ["University of Virginia", media("virginia", "University of Virginia", "UVA", "#E57200", "Charlottesville, VA", [],
    "The University of Virginia Rotunda viewed from the Lawn", "Rotunda Building.jpg", "Christopher Q", "CC BY-SA 4.0")],
  ["University of Wisconsin-Madison", media("wisconsin", "UW–Madison", "UW", "#C5050C", "Madison, WI", ["Middleton, WI"],
    "Bascom Hall on the University of Wisconsin–Madison campus", "Bascom Hall.jpg", "James Steakley", "CC BY-SA 3.0")]
]);

const byCity = new Map([...campusMedia.values()].flatMap(record => record.cities.map(city => [city, record])));

export function mediaForPlace(place) {
  const name = place?.replace(/^(campus|city):/, "");
  return campusMedia.get(name) ?? byCity.get(name);
}
