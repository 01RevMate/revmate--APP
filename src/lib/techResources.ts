/** Editorial source catalogue. These are references, never executable downloads.
 * Publisher documentation was checked on the date below; inclusion is not a
 * code/safety audit, vehicle fitment guarantee, endorsement or partnership.
 */
export const RESOURCE_CATEGORIES = {
  repositories: "Code & repositories",
  apps: "Apps & diagnostics",
  retrofits: "Infotainment & retrofits",
  ownership: "Official ownership info",
  ev: "Electric & hybrid",
} as const;
export type ResourceCategory = keyof typeof RESOURCE_CATEGORIES;
export type ResourceLink = { label: string; url: string };
export type TechResource = {
  id: string; title: string; publisher: string; category: ResourceCategory;
  summary: string; compatibility: string; makes: readonly string[];
  review: string; caution: string; status: "Official service" | "Publisher documented" | "Experimental";
  checked: string; links: readonly ResourceLink[]; licence?: string;
};
const CHECKED = "2027-01-02";
const entries: TechResource[] = [
  { id:"mot-history", title:"MOT history & safety recalls", publisher:"DVSA / GOV.UK", category:"ownership",
    summary:"Official MOT results, recorded mileage, advisories and safety recall checks.",
    compatibility:"UK registered vehicles; coverage varies by vehicle category and test date.", makes:[],
    review:"Start with the official record when researching a used car. The public service is free.",
    caution:"Not a complete service history or roadworthiness guarantee. Check the car and outstanding recalls with the manufacturer.",
    status:"Official service", checked:CHECKED, links:[{label:"Check MOT history",url:"https://www.gov.uk/check-mot-history"},{label:"Check safety recalls",url:"https://www.gov.uk/check-vehicle-recall"},{label:"Developer API documentation",url:"https://documentation.history.mot.api.gov.uk/"}] },
  { id:"bimmercode", title:"BimmerCode", publisher:"BimmerCode", category:"apps",
    summary:"Vehicle-specific customisation app for supported BMW, MINI and Toyota Supra models.",
    compatibility:"iOS and Android; exact equipment, model year and approved adapter determine available options.", makes:["BMW","MINI","Toyota"],
    review:"The publisher provides a useful model-by-model compatibility list and an adapter guide. Check these before paying.",
    caution:"Coding changes vehicle settings. Use qualified help when unsure; this listing does not recommend changing safety or emissions systems.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Supported vehicles",url:"https://bimmercode.app/vehicles/bmw/"},{label:"Official manual",url:"https://bimmercode.app/manual/"}] },
  { id:"obdeleven", title:"OBDeleven", publisher:"OBDeleven", category:"apps",
    summary:"Multi-brand diagnostics and model-dependent convenience customisation with a dedicated Bluetooth adapter.",
    compatibility:"Selected Volkswagen Group, BMW Group, Toyota/Lexus, Mercedes and other supported vehicles; market, model and plan limitations apply.", makes:["Volkswagen","Audi","Škoda","SEAT","CUPRA","BMW","MINI","Toyota","Lexus","Mercedes-Benz"],
    review:"Official model and regional support documentation is available; basic OBD support is not equivalent to full module access.",
    caution:"Check the exact car and subscription before purchase. No security, emissions or safety-system changes recommended.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Official compatibility",url:"https://support.obdeleven.com/en/articles/5603309-does-obdeleven-support-my-vehicle"},{label:"Publisher website",url:"https://obdeleven.com/"}] },
  { id:"car-scanner", title:"Car Scanner ELM OBD2", publisher:"Car Scanner", category:"apps",
    summary:"Mobile app for reading supported diagnostic data, fault codes and vehicle profiles.",
    compatibility:"iOS and Android; compatible OBD-II vehicles and adapter required. Advanced readings depend on profile.", makes:[],
    review:"The developer maintains model-specific profile change notes and an adapter compatibility guide.",
    caution:"A fault code alone is not a diagnosis. Confirm what the vehicle and adapter actually support; avoid clearing evidence before a repair.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Compatibility",url:"https://www.carscanner.info/compatibility/"},{label:"Profile updates",url:"https://www.carscanner.info/profile-database-changelog/"},{label:"Support FAQ",url:"https://www.carscanner.info/faq/"}] },
  { id:"bimmer-hq", title:"Bimmer HQ & Boring Lights", publisher:"Boring Mods", category:"retrofits",
    summary:"Independent BMW iDrive app tools and in-car lighting features on selected systems.",
    compatibility:"NBT and NBT Evo are distinct. Original NBT support has limitations; version 1.0.38 excludes Phone Link pairing on original NBT.", makes:["BMW"],
    review:"Read the exact head-unit/version setup documentation. A working in-car app does not mean its phone-link features work.",
    caution:"Keep custom lighting off public roads. Do not change vehicle software or install unsupported packages; consult the developer or installer.",
    status:"Experimental", checked:CHECKED, links:[{label:"Bimmer HQ publisher",url:"https://boringmods.com/idrivehq/"},{label:"iDrive compatibility guide",url:"https://lights.boringmods.com/idrive-download.html"}] },
  { id:"nbt-aacp", title:"nbt-aacp", publisher:"Valinet", category:"repositories",
    summary:"Independent source project exploring Android Auto and CarPlay for original BMW NBT.",
    compatibility:"Original NBT only; exact firmware, release, phone and vehicle equipment matter.", makes:["BMW"],
    review:"Public source, change history and compatibility reports are available. Pre-releases are not the same as stable vehicle-tested builds.",
    caution:"Experimental aftermarket head-unit modification. This is an editorial source link, not an installation guide, download mirror, security audit or commercial integration.",
    licence:"Mixed terms; main project PolyForm Noncommercial, individual components may use other licences. Obtain permission for commercial reuse.",
    status:"Experimental", checked:CHECKED, links:[{label:"Official repository",url:"https://github.com/valinet/nbt-aacp"},{label:"Release notes",url:"https://github.com/valinet/nbt-aacp/releases"},{label:"Licence notices",url:"https://github.com/valinet/nbt-aacp/blob/main/NOTICE.md"}] },
  { id:"nbtfoundry", title:"NBTFoundry Manager", publisher:"NBTFoundry", category:"repositories",
    summary:"Independent app ecosystem and developer SDK for selected BMW iDrive systems.",
    compatibility:"NBT Evo focus; classic NBT is beta. Check the exact manager release and head unit.", makes:["BMW"],
    review:"Public development history and release notes make it possible to follow changes; this is a watch-list entry, not an approved vehicle install.",
    caution:"Advanced firmware-related work; do not install or combine with other modifications without exact compatibility and appropriate support.",
    licence:"Check the licence and notices in each repository; the desktop installer is GPL-3.0-or-later.",
    status:"Experimental", checked:CHECKED, links:[{label:"Publisher repositories",url:"https://github.com/NBTFoundry/"},{label:"Manager release notes",url:"https://github.com/NBTFoundry/manager/releases"}] },
  { id:"ediabaslib", title:"EdiabasLib / Deep OBD", publisher:"uholeschak", category:"repositories",
    summary:"Developer library and Android diagnostic project for selected BMW and VAG systems.",
    compatibility:"Exact protocols, ECU data and supported adapters are required. Some VAG support is experimental.", makes:["BMW","Volkswagen","Audi","Škoda","SEAT"],
    review:"The source repository and adapter type list clarify how support varies. Useful for developer research, not a beginner universal scanner.",
    caution:"No vehicle programming instructions or proprietary calibration files are hosted by RevMate.",
    licence:"GPL-3.0; respect third-party components and data rights.",
    status:"Experimental", checked:CHECKED, links:[{label:"Official repository",url:"https://github.com/uholeschak/ediabaslib"},{label:"Supported adapter types",url:"https://github.com/uholeschak/ediabaslib/blob/master/docs/AdapterTypes.md"}] },
  { id:"ovms", title:"Open Vehicle Monitoring System", publisher:"Open Vehicles", category:"repositories",
    summary:"Community-developed vehicle monitoring project with support for selected electric vehicles.",
    compatibility:"Model-specific modules and hardware; not every EV or function is supported.", makes:[],
    review:"Public source and component licence notices are available. Read vehicle-specific documentation before deciding whether it fits your needs.",
    caution:"Vehicle and location information can be sensitive. Do not expose remote controls, credentials or account access.",
    licence:"Main project MIT; individual components carry their own terms.",
    status:"Experimental", checked:CHECKED, links:[{label:"Official repository",url:"https://github.com/openvehicles/Open-Vehicle-Monitoring-System-3"},{label:"Licence",url:"https://github.com/openvehicles/Open-Vehicle-Monitoring-System-3/blob/master/LICENSE"}] },
  { id:"incartec", title:"InCarTec retrofit compatibility", publisher:"InCarTec", category:"retrofits",
    summary:"UK supplier of car audio, camera and CarPlay / Android Auto upgrade interfaces.",
    compatibility:"Vehicle build date, original screen and infotainment unit must match the specific kit.", makes:["BMW","Audi","Volkswagen"],
    review:"Publisher fitment pages explain why model name alone is not enough. Useful before asking an installer for a quote.",
    caution:"Check fitment, retained safety functions, price and returns with the supplier. No affiliation or endorsement.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Official product catalogue",url:"https://incartec.co.uk/"},{label:"Example Audi compatibility",url:"https://incartec.co.uk/product/Audi-Q5-Apple-CarPlay-Android-Auto-Retrofit-Interface-MMI-3G-27-842"}] },
  { id:"volvo-connectivity", title:"Volvo connected services changes", publisher:"Volvo Cars UK", category:"ownership",
    summary:"Manufacturer advice on the impact of the 2G and 3G network phase-out.",
    compatibility:"Selected Volvo model years and modem types; look up your own car.", makes:["Volvo"],
    review:"Manufacturer documentation distinguishes upgradeable vehicles from those losing services. A good starting point when an app stops working.",
    caution:"Emergency and remote features may be affected. Follow Volvo's specific guidance; do not rely on unverified replacement services.",
    status:"Official service", checked:CHECKED, links:[{label:"Volvo UK support",url:"https://www.volvocars.com/uk/support/topic/2g-3g-phase-out/"}] },
  { id:"hevra", title:"HEVRA independent specialists", publisher:"Hybrid and Electric Vehicle Repair Alliance", category:"ev",
    summary:"Network of independent electric and hybrid vehicle repair specialists.",
    compatibility:"EV and hybrid cars; check coverage and each workshop's qualifications.", makes:[],
    review:"HEVRA describes an assessment of member qualifications, tools and equipment. Use its directory to find relevant support.",
    caution:"Confirm the individual garage can work on the exact vehicle. High-voltage work requires trained professionals.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Official specialist network",url:"https://hevra.org.uk/"}] },
  { id:"clearwatt", title:"ClearWatt battery health", publisher:"ClearWatt", category:"ev",
    summary:"Independent EV battery health and range assessment app for supported vehicles.",
    compatibility:"Electric vehicles; check the publisher's current compatibility, testing method and pricing.", makes:[],
    review:"A useful way to research evidence before buying or selling a used EV. Results are specific to a vehicle and date.",
    caution:"A report is not a warranty or a guarantee of future range. Read data-sharing terms before connecting a car or phone.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Owner battery health information",url:"https://clearwatt.co.uk/got-an-ev"}] },
  { id:"aviloo", title:"AVILOO independent battery report", publisher:"AVILOO", category:"ev",
    summary:"Independent battery test and certificate for supported used EVs and plug-in hybrids.",
    compatibility:"Electric and plug-in hybrid vehicles supported by the relevant test.", makes:[],
    review:"A dated battery certificate can add evidence to a used EV listing, rather than relying on displayed range alone.",
    caution:"A report describes condition at testing time and cannot detect every defect. Check actual vehicle and certificate.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Battery certificate details",url:"https://aviloo.com/en/aviloo-certified"}] },
  { id:"zapmap", title:"Zapmap charging information", publisher:"Zapmap", category:"ev",
    summary:"UK public charging information, route planning and charge point services.",
    compatibility:"Electric vehicles in supported regions; connector, network and live data coverage varies.", makes:[],
    review:"The publisher offers charging data products and business APIs. RevMate links to the official resource; no partnership or data integration claimed.",
    caution:"Check charger operator status and price before travel. External data and payment terms apply.",
    status:"Publisher documented", checked:CHECKED, links:[{label:"Official website",url:"https://www.zapmap.com/"},{label:"Business API information",url:"https://www.zapmap.com/for-business/products/zapmap-spark"}] },
];
export const TECH_RESOURCES: readonly TechResource[] = entries;
export const RESOURCE_MAKES = [...new Set(entries.flatMap((resource) => resource.makes))].sort((a,b) => a.localeCompare(b));
export function normaliseResourceMake(value: unknown) {
  return typeof value === "string" ? RESOURCE_MAKES.find(make => make.toLocaleLowerCase("en-GB") === value.trim().toLocaleLowerCase("en-GB")) : undefined;
}
export function findTechResource(id: unknown) {
  return typeof id === "string" ? TECH_RESOURCES.find((resource) => resource.id === id) : undefined;
}
export function filterTechResources(query: string, category: ResourceCategory | "all", make: string) {
  const tokens = query.trim().toLocaleLowerCase("en-GB").split(/\s+/).filter(Boolean);
  return TECH_RESOURCES.filter((resource) => {
    if (category !== "all" && resource.category !== category) return false;
    // General resources remain visible but do not assert compatibility.
    if (make !== "all" && resource.makes.length && !resource.makes.includes(make)) return false;
    const text = [resource.title,resource.publisher,resource.summary,resource.compatibility,resource.review,RESOURCE_CATEGORIES[resource.category],...resource.makes].join(" ").toLocaleLowerCase("en-GB");
    return tokens.every((token) => text.includes(token));
  });
}
export function techResourceUrl(id: string) {
  return findTechResource(id) ? `https://revmate.co.uk/tech/${encodeURIComponent(id)}` : "https://revmate.co.uk/tech";
}

/** Session-only comparison, no personal data or network. */
export function toggleComparison(current: readonly string[], id: string): string[] {
  const valid = [...new Set(current.filter(value => !!findTechResource(value)))].slice(0, 3);
  if (valid.includes(id)) return valid.filter(value => value !== id);
  return findTechResource(id) && valid.length < 3 ? [...valid, id] : valid;
}
const FITMENT_CHECKLISTS: Record<ResourceCategory, readonly string[]> = {
  repositories: ["Read the release notes for my exact hardware", "Check licence and whether the release is experimental", "Confirm supported versions with the maintainer", "Arrange a recovery plan and qualified help if needed"],
  apps: ["Check my exact make, model and year", "Check required adapter and phone support", "Confirm costs and subscription requirements", "Read the publisher's compatibility and privacy guidance"],
  retrofits: ["Identify my exact head unit and version", "Check the original equipment and retained functions", "Confirm the kit or app supports my hardware", "Check support and recovery options before changes"],
  ownership: ["Check the vehicle identity against official documents", "Check the date and coverage of official records", "Follow up any unresolved advisories or recalls"],
  ev: ["Check exact vehicle and connector or test method", "Confirm coverage, cost and data-sharing terms", "Check qualifications for vehicle or high-voltage work"],
};
export function getFitmentChecklist(category: ResourceCategory): readonly string[] {
  return FITMENT_CHECKLISTS[category];
}
