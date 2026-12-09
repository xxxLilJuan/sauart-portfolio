const filters = document.querySelector(".filters");
const buttons = filters.querySelectorAll("button[data-filter]");
const projects = document.querySelectorAll(".project");
const status = document.querySelector("#filter-status");

filters.hidden = false;

for (const button of buttons) {
  button.addEventListener("click", () => {
    const category = button.dataset.filter;
    let visibleProjects = 0;

    for (const option of buttons) {
      option.setAttribute("aria-pressed", String(option === button));
    }

    for (const project of projects) {
      const matches = category === "all" || project.dataset.category === category;
      project.hidden = !matches;
      visibleProjects += Number(matches);
    }

    status.textContent = `${visibleProjects} projects shown.`;
  });
}
