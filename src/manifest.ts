const common = {
  version: "1.3.0",
  resources: ["stream"],
  types: ["movie", "series"],
  catalogs: [],
  idPrefixes: ["tt"]
};

export const manifests = {
  vf: {
    ...common,
    id: "dev.selmi.frembedded",
    name: "VF · Audio français",
    description: "Films et séries avec une piste audio française détectée."
  },
  stfr: {
    ...common,
    id: "dev.selmi.frembedded.stfr",
    name: "Sous-titres FR",
    description: "VOSTFR en premier, puis vidéos avec sous-titres français sans indication de VO."
  }
};
