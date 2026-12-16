const courseSelect = document.querySelector('#course-select');
const studentChoices = [...document.querySelectorAll('.student-choice')];

courseSelect.addEventListener('change', () => {
  studentChoices.forEach((choice) => {
    const checkbox = choice.querySelector('input');
    const belongsToCourse = choice.dataset.course === courseSelect.value;
    checkbox.disabled = !belongsToCourse;
    checkbox.checked = belongsToCourse;
  });
});
