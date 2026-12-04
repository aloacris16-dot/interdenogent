const standingsTable = document.querySelector(".standings-table");
const statisticsBody = document.querySelector("#statistics-body");

if (!standingsTable || !statisticsBody) {
  throw new Error("Les statistiques ne trouvent pas les éléments HTML requis.");
}

const sourceRows = [...standingsTable.querySelectorAll("tbody tr")];

if (sourceRows.length === 0) {
  throw new Error("Le classement ne contient aucune équipe à traiter.");
}

const readNumber = (cell, teamName, columnName) => {
  const value = Number(cell.textContent.trim());

  if (!Number.isFinite(value)) {
    throw new Error(`Valeur ${columnName} invalide pour ${teamName}.`);
  }

  return value;
};

const teams = sourceRows.map((row) => {
  const cells = [...row.cells];
  const teamName = cells[1]?.querySelector(".team-name");
  const name = teamName?.textContent.trim();

  if (cells.length !== 11 || !name) {
    throw new Error("Une ligne du classement principal est incomplète.");
  }

  return {
    name,
    clubCell: cells[1],
    position: readNumber(cells[0], name, "position"),
    points: readNumber(cells[2], name, "points"),
    played: readNumber(cells[3], name, "matchs joués"),
    goalsFor: readNumber(cells[8], name, "buts inscrits"),
    goalsAgainst: readNumber(cells[9], name, "buts encaissés"),
    isInterNogent: row.classList.contains("club-inter-nogent"),
  };
});

const averageFormatter = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const fragment = document.createDocumentFragment();

teams.forEach((team) => {
  const row = document.createElement("tr");
  const positionCell = document.createElement("td");
  const playedCell = document.createElement("td");
  const goalsForAverageCell = document.createElement("td");
  const goalsAgainstAverageCell = document.createElement("td");
  const pointsAverageCell = document.createElement("td");

  row.classList.toggle("ranking-leading", team.position <= 3);
  row.classList.toggle("club-inter-nogent", team.isInterNogent);

  positionCell.className = "position-cell";
  positionCell.textContent = String(team.position);
  playedCell.className = "metric-cell";
  playedCell.textContent = String(team.played);
  goalsForAverageCell.className = "metric-cell";
  goalsAgainstAverageCell.className = "metric-cell";
  pointsAverageCell.className = "metric-cell";

  if (team.played === 0) {
    goalsForAverageCell.textContent = "—";
    goalsAgainstAverageCell.textContent = "—";
    pointsAverageCell.textContent = "—";
  } else {
    goalsForAverageCell.textContent = averageFormatter.format(team.goalsFor / team.played);
    goalsAgainstAverageCell.textContent = averageFormatter.format(team.goalsAgainst / team.played);
    pointsAverageCell.textContent = averageFormatter.format(team.points / team.played);
  }

  row.append(
    positionCell,
    team.clubCell.cloneNode(true),
    playedCell,
    goalsForAverageCell,
    goalsAgainstAverageCell,
    pointsAverageCell,
  );
  fragment.append(row);
});

statisticsBody.replaceChildren(fragment);
