// Site navigation data: mirrors the original WordPress main menu (URLs preserved).
// Plain JavaScript (not TypeScript) so next.config.mjs can import it at server start
// without needing the SWC compiler, which can't load on GLIBC 2.28 servers.

/** @typedef {{ label: string; href: string; description?: string; children?: NavItem[] }} NavItem */

/** @type {NavItem[]} */
export const businesses = [
  {
    label: "MH Engineering",
    href: "/mh-engineering/",
    description: "Calibration, inspection, maintenance & training",
    children: [
      {
        label: "Calibration Services",
        href: "/calibration/",
        children: [
          { label: "Electrical Calibration", href: "/electrical-calibration/" },
          { label: "Pressure Calibration", href: "/pressure-calibration/" },
          { label: "Temperature Calibration", href: "/temperature-calibration/" },
          { label: "Length Calibration", href: "/length-calibration/" },
          { label: "Mass Calibration", href: "/mass-calibration/" },
          { label: "Weighing Scale", href: "/weighing-scale-weighing-balances-calibration/" },
          { label: "Thickness Calibration", href: "/thickness-calibration/" },
          { label: "Torque Calibration", href: "/torque-calibration/" },
          { label: "Volume Calibration", href: "/volume-calibration/" },
          { label: "Distance Calibration", href: "/distance-calibration/" },
          { label: "Light Calibration", href: "/light-calibration/" },
          { label: "Humidity Calibration", href: "/humidity-calibration/" },
        ],
      },
      {
        label: "Inspection Services",
        href: "/inspection-services/",
        children: [
          { label: "NDT Inspection", href: "/ndt-inspection/" },
          { label: "Lifting Equipment & Accessories Inspection", href: "/lifting-equipment-accessories-inspection/" },
          { label: "Fork lifter & Mobile Crane Inspection", href: "/fork-lifter-mobile-crane-inspection/" },
          { label: "OCTG Inspection", href: "/octg-inspection/" },
          { label: "Drop Objects Survey", href: "/drop-objects-survey/" },
          { label: "Drilling Rig Inspection", href: "/drilling-rig-inspection/" },
          { label: "Phase-Array Inspection", href: "/phase-array-inspection/" },
          { label: "Rope Access", href: "/rope-access/" },
          { label: "Earth Moving Machinery Inspection", href: "/earth-moving-machinery-inspection/" },
          { label: "Elevator Inspection", href: "/elevator-inspection/" },
        ],
      },
      {
        label: "Maintenance Services",
        href: "/maintenance-services/",
        children: [
          { label: "Electrical & Electronic Equipment", href: "/electrical-electronic-equipment/" },
          { label: "Elevators & Cranes Maintenance", href: "/elevators-cranes-maintenance/" },
        ],
      },
      { label: "Elevator Installation", href: "/elevator-installation/" },
      { label: "Training Services", href: "/training-services/" },
    ],
  },
  {
    label: "MH Logistics",
    href: "/mh-logistics/",
    description: "Transport rental, project logistics, freight, customs & warehousing",
    children: [
      {
        label: "Transportation",
        href: "/transportation/",
        children: [
          { label: "17ft Container Rental", href: "/17ft-container-rental-service/" },
          { label: "20ft Container Rental", href: "/20ft-container-rental-service/" },
          { label: "40ft Flatbed Trailer Rental", href: "/40ft-flatbed-trailer-rental-service/" },
          { label: "Mazda Truck Rental", href: "/mazda-truck-rental-service/" },
          { label: "Shehzore Truck Rental", href: "/shehzore-truck-rental-service/" },
          { label: "Bulletproof Vehicle Rental", href: "/bulletproof-vehicle-rental-service/" },
          { label: "4×4 Pickups Rental", href: "/4x4-pickups-truck-rental-service/" },
          { label: "Forklifter Rental Service", href: "/forklifter-rental-service/" },
          { label: "Crane Rental Services", href: "/crane-rental-services/" },
        ],
      },
      { label: "Project Logistics", href: "/project-logistics/" },
      { label: "Lifting & Heavy-Duty Equipment", href: "/lifting-heavy-duty-equipment/" },
      { label: "Land & Rail Transportation", href: "/land-rail-transportation/" },
      { label: "International Transit Trade", href: "/international-transit-trade/" },
      { label: "Freight Forwarding", href: "/freight-forwarding/" },
      { label: "Door-to-Door Logistics", href: "/door-to-door-logistics/" },
      { label: "Custom Clearance", href: "/custom-clearance/" },
      { label: "Warehouse & Distribution", href: "/warehouse-distribution/" },
      { label: "Home Shifting", href: "/home-shifting/" },
    ],
  },
  {
    label: "Minerals",
    href: "/minerals/",
    description: "Industrial minerals sourcing & supply",
    children: [
      { label: "Silica Sand", href: "/silica-sand/" },
      { label: "Soda Feldspar", href: "/soda-feldspar/" },
      { label: "Bentonite Clay", href: "/bentonite-powder/" },
      { label: "China Clay", href: "/china-clay-powder/" },
      { label: "Ball Clay", href: "/ball-clay/" },
    ],
  },
  {
    label: "MH Marketing",
    href: "/mh-marketing/",
    description: "Marketing, staffing, events & research",
    children: [
      { label: "MH Marketing & Management", href: "/mh-marketing-management-advantages/" },
      { label: "MH Marketing Services", href: "/mh-marketing-services/" },
      { label: "MH Staffing", href: "/mh-staffing/" },
      { label: "Copywriting & Documentary", href: "/copywriting-documentary/" },
      { label: "Event Management", href: "/event-management/" },
      { label: "Market Research", href: "/market-research/" },
    ],
  },
];

/** @type {NavItem[]} */
export const projects = [
  { label: "Coastal Belt Transportation", href: "/coastal-belt-transportation/" },
  { label: "Bricks", href: "/bricks/" },
  { label: "Transportation at Height", href: "/transportation-at-hieght/" },
  { label: "Equipment Calibration", href: "/afeef-packages-equipment-calibration/" },
  { label: "Weighbridge Calibration", href: "/weighbridge-calibration/" },
  { label: "Forklift Operator Training", href: "/forklift-operator-training-pak-suzuki/" },
];

/** @type {NavItem[]} */
export const mainNav = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about-us/" },
  { label: "Our Businesses", href: "/services/", children: businesses },
  { label: "Our Projects", href: "/our-projects/", children: projects },
  { label: "Gallery", href: "/gallery/" },
  { label: "Blog", href: "/blog/" },
  { label: "Contact Us", href: "/contact-us/" },
];
