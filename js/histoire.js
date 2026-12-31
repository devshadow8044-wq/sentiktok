const SCENARIOS={
  mbour:{nom:'Départ de Mbour (jour)',ciel:0xa9d6ea,pluie:false},
  stlouis:{nom:'Saint-Louis, nuit de tempête',ciel:0x1b2a3d,pluie:true}
};
const REPLIQUES=['Moussa : « Ma mère a vendu ses bijoux pour ce voyage. »','Awa : « Je voulais ouvrir un atelier de couture. »','Ibou : « La pêche ne nourrit plus la famille. »','Fatou : « J’ai froid. On est encore loin ? »','Cheikh : « Mon frère est parti. Nous attendons toujours son appel. »','Vieux Pape : « La mer ne pardonne pas, mes enfants. »'];
const ALEAS=[['Une grosse vague trempe les provisions.',{eau:-8,moral:-8}],['Un passager partage son eau.',{eau:6,moral:8}],['Fuite de carburant !',{essence:-10,moral:-5}],['Les passagers chantent pour se donner du courage.',{moral:10}]];
// [seconde, texte, choix : [libellé, effets ou fin]]
const ETAPES=[
 [15,'La houle grossit. Un jeune a peur et demande à rentrer.',[['Faire demi-tour','retour'],['Le rassurer et continuer',{moral:-10}]]],
 [35,'Le moteur tousse puis s’arrête.',[['Appeler les secours','secours'],['Réparer seul',{essence:-20,eau:-20,moral:-15}]]],
 [58,'Deux passagers sont malades. Personne ne sait où vous êtes.',[['Appeler les secours','secours'],['Continuer',{eau:-25,moral:-25}]]],
 [80,'L’eau entre dans la pirogue.',[['Appeler les secours','secours'],['Continuer','drame']]]
];
const FINS={retour:'Demi-tour : tout le monde rentre vivant au quai, où les familles attendent.',secours:'Le bateau de secours arrive. Les passagers sont épuisés mais vivants.',drame:'La pirogue chavire. Tous les passagers ne sont pas retrouvés.'};
