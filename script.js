document.addEventListener('DOMContentLoaded', () => {
  const steps = [...document.querySelectorAll('.step-section')];
  const progressBar = document.querySelector('.progress-bar');
  const resultsEl = document.getElementById('results');
  const profileCard = document.getElementById('profile-card');

  let step = 1,
      profile = {};

  const showStep = n => {
    steps.forEach(s => s.classList.add('hidden'));
    document.querySelector(`.step-section[data-step="${n}"]`)
            .classList.remove('hidden');
    progressBar.style.width = `${((n-1)/(steps.length-1))*100}%`;
    step = n;
  };

  // Step1 → Step2
  document.getElementById('next1').onclick = () => {
    const age = +document.getElementById('age').value,
          wt  = +document.getElementById('weight').value;
    if (!age || !wt) return alert('Age & weight required');
    profile.name = document.getElementById('name').value || '–';
    profile.age  = age;
    profile.weight = wt;
    showStep(2);
  };
  // Step2 nav
  document.getElementById('prev2').onclick = () => showStep(1);
  document.getElementById('next2').onclick = () => {
    profile.history = document.getElementById('history').value || '–';
    showStep(3);
  };
  // Step3 nav
  document.getElementById('prev3').onclick = () => showStep(2);
  const otherCb = document.getElementById('allergy-other-checkbox'),
        otherTa = document.getElementById('allergy-other');
  otherCb.addEventListener('change', () => {
    otherTa.classList.toggle('hidden', !otherCb.checked);
  });
  document.getElementById('next3').onclick = () => {
    const allergies = [...document.querySelectorAll('input[name="allergy"]:checked')]
      .map(cb => cb.value);
    if (otherCb.checked && otherTa.value.trim()) {
      allergies.push(otherTa.value.trim());
    }
    profile.allergies = allergies.length ? allergies : ['–'];
    showStep(4);
  };
  // Step4 nav
  document.getElementById('prev4').onclick = () => showStep(3);

  // Analyze
  document.getElementById('analyze').onclick = async () => {
    profile.medicine = document.getElementById('medicine').value.trim();
    if (!profile.medicine) return alert('Enter a medication');
    resultsEl.classList.remove('hidden');
    profileCard.classList.remove('hidden');
    renderProfile();

    // loading…
    ['list-se','list-prev','list-doc'].forEach(id => {
      document.getElementById(id).innerHTML = '<li>Loading…</li>';
    });

    try {
      const analysis = await callQwen(profile);
      renderResults(analysis);
    } catch (e) {
      alert('Analysis error');
      console.error(e);
    }
  };

  // Restart
  document.getElementById('restart').onclick = () => {
    resultsEl.classList.add('hidden');
    profileCard.classList.add('hidden');
    showStep(1);
  };

  // Qwen API call
  async function callQwen(data) {
    const res = await fetch(
      'https://api.qwen.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type':'application/json',
          Authorization:'Bearer YOUR_API_KEY'
        },
        body: JSON.stringify({
          model: 'qwen-medical-v1',
          messages: [{
            role: 'user',
            content: JSON.stringify({
              prompt: 'List common side-effects, prevention tips, and when to see a doctor for',
              profile: data
            })
          }],
          max_tokens: 500
        })
      }
    );
    const js = await res.json();
    return JSON.parse(js.choices[0].message.content);
  }

  // Render full profile above results
  function renderProfile() {
    profileCard.innerHTML = '<h3>User Profile</h3><ul></ul>';
    const ul = profileCard.querySelector('ul');
    [
      ['Name', profile.name],
      ['Age', profile.age],
      ['Weight', profile.weight + ' kg'],
      ['History', profile.history],
      ['Allergies', profile.allergies.join(', ')],
      ['Medicine', profile.medicine]
    ].forEach(([k,v]) => {
      ul.innerHTML += `<li><strong>${k}:</strong> ${v}</li>`;
    });
  }

  // Populate analysis lists
  function renderResults({ sideEffects, prevention, doctorAdvice }) {
    document.getElementById('list-se').innerHTML =
      sideEffects.map(x => `<li>${x}</li>`).join('');
    document.getElementById('list-prev').innerHTML =
      prevention.map(x => `<li>${x}</li>`).join('');
    document.getElementById('list-doc').innerHTML =
      doctorAdvice.map(x => `<li>${x}</li>`).join('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  showStep(1);
});