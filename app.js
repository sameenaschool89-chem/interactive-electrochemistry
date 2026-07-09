// --- 1. REFERNCE DATA & STATE ---
const REDUCTION_POTENTIALS = {
    'Mg': { name: 'Magnesium', E0: -2.37, valency: 2, color: '#e2e8f0', ionColor: 'rgba(226, 232, 240, 0.4)' },
    'Al': { name: 'Aluminium', E0: -1.66, valency: 3, color: '#cbd5e1', ionColor: 'rgba(203, 213, 225, 0.4)' },
    'Zn': { name: 'Zinc', E0: -0.76, valency: 2, color: '#a1a1aa', ionColor: 'rgba(161, 161, 170, 0.4)' },
    'Fe': { name: 'Iron', E0: -0.44, valency: 2, color: '#b91c1c', ionColor: 'rgba(185, 28, 28, 0.3)' },
    'Ni': { name: 'Nickel', E0: -0.25, valency: 2, color: '#78716c', ionColor: 'rgba(120, 113, 108, 0.4)' },
    'Pb': { name: 'Lead', E0: -0.13, valency: 2, color: '#475569', ionColor: 'rgba(71, 85, 105, 0.4)' },
    'H':  { name: 'Hydrogen (Pt)', E0: 0.00, valency: 1, color: '#1e293b', ionColor: 'rgba(56, 189, 248, 0.4)' },
    'Cu': { name: 'Copper', E0: 0.34, valency: 2, color: '#b45309', ionColor: 'rgba(0, 114, 255, 0.4)' },
    'Ag': { name: 'Silver', E0: 0.80, valency: 1, color: '#f1f5f9', ionColor: 'rgba(148, 163, 184, 0.4)' }
};

const FARADAY_METALS = {
    'Cu': { name: 'Copper', molarMass: 63.55, valency: 2, color: '#b45309', solColor: 'rgba(0, 114, 255, 0.15)' },
    'Ag': { name: 'Silver', molarMass: 107.87, valency: 1, color: '#cbd5e1', solColor: 'rgba(148, 163, 184, 0.15)' },
    'Au': { name: 'Gold', molarMass: 196.97, valency: 3, color: '#fbbf24', solColor: 'rgba(251, 191, 36, 0.15)' },
    'Zn': { name: 'Zinc', molarMass: 65.38, valency: 2, color: '#71717a', solColor: 'rgba(113, 113, 122, 0.15)' }
};

const KOHLRAUSCH_DATA = {
    electrolytes: {
        'HCl': { label: 'HCl', value: 426.2 },
        'NaCl': { label: 'NaCl', value: 126.5 },
        'CH3COONa': { label: 'CH₃COONa', value: 91.0 },
        'NH4Cl': { label: 'NH₄Cl', value: 129.8 },
        'NaOH': { label: 'NaOH', value: 248.1 },
        'MgCl2': { label: 'MgCl₂', value: 258.6 },
        'Na2SO4': { label: 'Na₂SO₄', value: 260.2 },
        'MgSO4': { label: 'MgSO₄', value: 266.0 }
    },
    puzzles: [
        {
            level: 1,
            targetFormula: 'CH₃COOH',
            targetName: 'Acetic Acid',
            deck: ['CH3COONa', 'HCl', 'NaCl'],
            solutionSlots: ['CH3COONa', '+', 'HCl', '-', 'NaCl'],
            answer: 390.7
        },
        {
            level: 2,
            targetFormula: 'NH₄OH',
            targetName: 'Ammonium Hydroxide',
            deck: ['NH4Cl', 'NaOH', 'NaCl'],
            solutionSlots: ['NH4Cl', '+', 'NaOH', '-', 'NaCl'],
            answer: 251.4
        },
        {
            level: 3,
            targetFormula: 'MgSO₄',
            targetName: 'Magnesium Sulfate',
            deck: ['MgCl2', 'Na2SO4', 'NaCl'],
            solutionSlots: ['MgCl2', '+', 'Na2SO4', '-', 'NaCl', '-', 'NaCl'], // MgCl2 + Na2SO4 - 2NaCl
            answer: 266.0
        }
    ]
};

// Global App State
let state = {
    score: 0,
    progress: 0,
    badges: [],
    galvanic: {
        mode: 'sandbox', // sandbox | challenge
        currentChallenge: null,
        anode: 'Zn',
        cathode: 'Cu',
        anodeConc: 1.0,
        cathodeConc: 1.0
    },
    nernst: {
        system: 'Zn-Cu',
        anodeConc: 1.0,
        cathodeConc: 1.0,
        temp: 298
    },
    faraday: {
        mode: 'sandbox', // sandbox | challenge
        currentChallenge: null,
        metal: 'Cu',
        current: 2.5,
        duration: 120, // in seconds
        isRunning: false,
        timeElapsed: 0,
        massDeposited: 0,
        chargePassed: 0,
        animationFrameId: null,
        startTime: null
    },
    kohlrausch: {
        levelIndex: 0,
        slots: {
            'slot-1': null,
            'op-1': null,
            'slot-2': null,
            'op-2': null,
            'slot-3': null
        },
        solvedCount: 0
    }
};

const FARADAY_CONST = 96487;

// --- 2. LIFE CYCLE & ROUTING ---
window.addEventListener('DOMContentLoaded', () => {
    loadLocalProgress();
    initRouting();
    initLessons();
    
    // Initialize specific simulations
    initGalvanicSimulation();
    initNernstExplorer();
    initFaradayWorkbench();
    initKohlrauschPuzzle();
    
    updateGlobalDashboardStats();
});

function initRouting() {
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-target');
            switchTab(target);
        });
    });
}

function switchTab(tabId) {
    // Update nav links state
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.nav-btn[data-target="${tabId}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    // Update panel visibility
    document.querySelectorAll('.content-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');

    // Special initialization on switch
    if (tabId === 'nernst') {
        setTimeout(drawNernstChart, 50); // Small delay to let container paint
    } else if (tabId === 'dashboard') {
        updateGlobalDashboardStats();
    }
}

// --- 3. PERSISTENCE & MODALS ---
function loadLocalProgress() {
    const saved = localStorage.getItem('electrochem_progress');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            state.score = parsed.score || 0;
            state.badges = parsed.badges || [];
            state.kohlrausch.solvedCount = parsed.solvedCount || 0;
            state.progress = parsed.progress || 0;
        } catch(e) {
            console.error("Error loading progress", e);
        }
    }
}

function saveLocalProgress() {
    const toSave = {
        score: state.score,
        badges: state.badges,
        solvedCount: state.kohlrausch.solvedCount,
        progress: state.progress
    };
    localStorage.setItem('electrochem_progress', JSON.stringify(toSave));
}

function updateGlobalDashboardStats() {
    const numBadges = state.badges.length;
    // Progress calculation based on badges & solved puzzles (max 4 badges)
    state.progress = Math.min(Math.round((numBadges / 4) * 100), 100);
    
    document.getElementById('stat-progress').textContent = `${state.progress}%`;
    document.getElementById('stat-score').textContent = state.score;
    document.getElementById('stat-achievements').textContent = `${numBadges}/4`;
    
    saveLocalProgress();
}

function showModal(title, msg, badgeIcon = '🏆') {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = msg;
    document.getElementById('modal-badge-icon').textContent = badgeIcon;
    document.getElementById('success-modal').classList.add('active');
}

function closeModal() {
    document.getElementById('success-modal').classList.remove('active');
}

function addPoints(pts, badgeId, badgeTitle, badgeIcon) {
    state.score += pts;
    if (badgeId && !state.badges.includes(badgeId)) {
        state.badges.push(badgeId);
        showModal(badgeTitle, `Fantastic job! You've unlocked the "${badgeTitle}" badge and earned +${pts} ElectroPoints!`, badgeIcon);
    }
    updateGlobalDashboardStats();
}

// --- 4. NCERT LESSONS ENGINE ---
function initLessons() {
    // Lessons load with the first active
}

function showLesson(lessonNum, btn) {
    document.querySelectorAll('.lesson-link').forEach(l => l.classList.remove('active'));
    btn.classList.add('active');
    
    document.querySelectorAll('.lesson-content').forEach(c => c.classList.remove('active'));
    document.getElementById(`lesson-1`).classList.remove('active'); // fallback
    
    const target = document.getElementById(`lesson-${lessonNum}`);
    if (target) target.classList.add('active');
}

// --- 5. GALVANIC CELL LAB CODE ---
function initGalvanicSimulation() {
    // Generate initial challenge
    generateGalvanicChallenge();
    updateGalvanicSimulation();
}

function setGalvanicMode(mode) {
    state.galvanic.mode = mode;
    document.getElementById('btn-sandbox').classList.toggle('active', mode === 'sandbox');
    document.getElementById('btn-challenge').classList.toggle('active', mode === 'challenge');
    
    document.getElementById('galvanic-sandbox-controls').classList.toggle('active', mode === 'sandbox');
    document.getElementById('galvanic-challenge-controls').classList.toggle('active', mode === 'challenge');
    
    updateGalvanicSimulation();
}

function updateGalvanicSimulation() {
    const isSandbox = state.galvanic.mode === 'sandbox';
    let anodeId, cathodeId;
    let anodeConc, cathodeConc;
    
    if (isSandbox) {
        anodeId = document.getElementById('anode-metal-select').value;
        cathodeId = document.getElementById('cathode-metal-select').value;
        anodeConc = parseFloat(document.getElementById('anode-conc-slider').value);
        cathodeConc = parseFloat(document.getElementById('cathode-conc-slider').value);
        
        document.getElementById('anode-conc-val').textContent = `${anodeConc.toFixed(2)} M`;
        document.getElementById('cathode-conc-val').textContent = `${cathodeConc.toFixed(2)} M`;
    } else {
        // In challenge mode, use selected dropdown value, but concentration is fixed at standard 1.0 M
        anodeId = document.getElementById('anode-metal-select').value;
        cathodeId = document.getElementById('cathode-metal-select').value;
        anodeConc = 1.0;
        cathodeConc = 1.0;
    }
    
    state.galvanic.anode = anodeId;
    state.galvanic.cathode = cathodeId;
    state.galvanic.anodeConc = anodeConc;
    state.galvanic.cathodeConc = cathodeConc;
    
    const anodeData = REDUCTION_POTENTIALS[anodeId];
    const cathodeData = REDUCTION_POTENTIALS[cathodeId];
    
    // Determine actual electrochemical flow
    // Electrons flow from the electrode with lower reduction potential (anode) to higher (cathode)
    let potentialDiff = cathodeData.E0 - anodeData.E0;
    let realAnode = anodeData;
    let realCathode = cathodeData;
    let realAnodeId = anodeId;
    let realCathodeId = cathodeId;
    let realAnodeConc = anodeConc;
    let realCathodeConc = cathodeConc;
    
    let isFlowing = true;
    if (potentialDiff < 0) {
        // Cells potentials are reversed! In physical chemistry standard anode/cathode definitions swap
        // but let's calculate active cell potential
        potentialDiff = anodeData.E0 - cathodeData.E0;
        realAnode = cathodeData;
        realCathode = anodeData;
        realAnodeId = cathodeId;
        realCathodeId = anodeId;
        realAnodeConc = cathodeConc;
        realCathodeConc = anodeConc;
    } else if (potentialDiff === 0) {
        isFlowing = false;
    }
    
    // Calculate Nernst Equation potential
    let actualPotential = 0;
    if (isFlowing) {
        // For cell reaction: n1 Anode_metal + n2 Cathode_ion -> n1 Anode_ion + n2 Cathode_metal
        // Simplification for standard chemistry labs:
        const nVal = Math.max(realAnode.valency, realCathode.valency);
        const Q = realAnodeConc / realCathodeConc;
        actualPotential = potentialDiff - (0.0592 / nVal) * Math.log10(Q);
        if (actualPotential < 0) actualPotential = 0; // cannot build negative battery voltage
    }
    
    // Visual Updates
    // Voltmeter Deflection (-3V to +3V mapped to -60deg to +60deg)
    const voltmeterNeedle = document.getElementById('voltmeter-needle');
    const voltageReadout = document.getElementById('voltage-readout');
    
    voltageReadout.textContent = `${actualPotential.toFixed(3)} V`;
    // Needle rotation (Ecell = 0 means 0deg, positive moves right)
    const angle = Math.min(Math.max((actualPotential) * 35, -65), 65);
    voltmeterNeedle.style.transform = `rotate(${angle}deg)`;
    
    // Set colors of electrodes
    const leftRod = document.getElementById('left-elec-rod');
    const rightRod = document.getElementById('right-elec-rod');
    
    leftRod.style.backgroundColor = anodeData.color;
    rightRod.style.backgroundColor = cathodeData.color;
    
    // Solutions
    const leftSol = document.getElementById('left-solution');
    const rightSol = document.getElementById('right-solution');
    leftSol.style.backgroundColor = anodeData.ionColor;
    rightSol.style.backgroundColor = cathodeData.ionColor;
    
    // Set labels
    document.getElementById('left-beaker-label').textContent = `${anodeData.name} Half-Cell (${anodeId}²⁺/⁺)`;
    document.getElementById('right-beaker-label').textContent = `${cathodeData.name} Half-Cell (${cathodeId}²⁺/⁺)`;
    
    // Show/hide platinum bubbler for SHE Hydrogen
    const leftBubbler = document.getElementById('left-bubbler');
    const rightBubbler = document.getElementById('right-bubbler');
    
    if (anodeId === 'H') {
        leftBubbler.style.display = 'block';
        leftRod.style.width = '6px';
        leftRod.style.backgroundColor = '#cbd5e1';
    } else {
        leftBubbler.style.display = 'none';
        leftRod.style.width = '30px';
    }
    
    if (cathodeId === 'H') {
        rightBubbler.style.display = 'block';
        rightRod.style.width = '6px';
        rightRod.style.backgroundColor = '#cbd5e1';
    } else {
        rightBubbler.style.display = 'none';
        rightRod.style.width = '30px';
    }
    
    // Electrons indicator & animation flow direction
    const electronsFlow = document.getElementById('electrons-indicator');
    const currentFlow = document.getElementById('current-indicator');
    const wireLeft = document.querySelector('.wire-left');
    const wireRight = document.querySelector('.wire-right');
    const bridgeLeft = document.querySelector('.left-flow');
    const bridgeRight = document.querySelector('.right-flow');
    
    if (isFlowing && actualPotential > 0) {
        document.querySelector('.flow-indicators').classList.add('active');
        
        if (realAnodeId === anodeId) {
            // Left is anode, electrons flow left-to-right along wires
            electronsFlow.textContent = '← Electrons Flow (Anode to Cathode)';
            electronsFlow.style.color = 'var(--neon-yellow)';
            currentFlow.textContent = 'Current Flow → (Cathode to Anode)';
            
            // Wire animation classes
            wireLeft.style.setProperty('--direction', 'normal');
            wireRight.style.setProperty('--direction', 'normal');
            
            // Ions flow in salt bridge (anions to left, cations to right)
            bridgeLeft.style.animation = 'flowSaltLeft 2s infinite linear';
            bridgeRight.style.animation = 'flowSaltRight 2s infinite linear';
        } else {
            // Right is anode, electrons flow right-to-left
            electronsFlow.textContent = 'Electrons Flow → (Anode to Cathode)';
            electronsFlow.style.color = 'var(--neon-pink)';
            currentFlow.textContent = '← Current Flow (Cathode to Anode)';
            
            wireLeft.style.setProperty('--direction', 'reverse');
            wireRight.style.setProperty('--direction', 'reverse');
            
            bridgeLeft.style.animation = 'flowSaltRight 2s infinite linear';
            bridgeRight.style.animation = 'flowSaltLeft 2s infinite linear';
        }
    } else {
        document.querySelector('.flow-indicators').classList.remove('active');
        bridgeLeft.style.animation = 'none';
        bridgeRight.style.animation = 'none';
    }
    
    // Dynamic Reactions display
    if (isFlowing) {
        const aVal = realAnode.valency;
        const cVal = realCathode.valency;
        
        let aRxn, cRxn, netRxn;
        
        if (realAnodeId === 'H') {
            aRxn = `H₂(g) &rarr; 2H⁺(aq) + 2e⁻`;
        } else {
            aRxn = `${realAnodeId}(s) &rarr; ${realAnodeId}${aVal === 1 ? '⁺' : aVal === 2 ? '²⁺' : '³⁺'}(aq) + ${aVal}e⁻`;
        }
        
        if (realCathodeId === 'H') {
            cRxn = `2H⁺(aq) + 2e⁻ &rarr; H₂(g)`;
        } else {
            cRxn = `${realCathodeId}${cVal === 1 ? '⁺' : cVal === 2 ? '²⁺' : '³⁺'}(aq) + ${cVal}e⁻ &rarr; ${realCathodeId}(s)`;
        }
        
        // Net reaction balanced coefficients
        // Least common multiple of valencies
        const lcm = (aVal * cVal) / gcd(aVal, cVal);
        const aCoeff = lcm / aVal;
        const cCoeff = lcm / cVal;
        
        const aCoeffStr = aCoeff === 1 ? '' : aCoeff;
        const cCoeffStr = cCoeff === 1 ? '' : cCoeff;
        
        const aIonCoeffStr = aCoeff === 1 ? '' : aCoeff;
        const cIonCoeffStr = cCoeff === 1 ? '' : cCoeff;
        
        let netReactants = [];
        let netProducts = [];
        
        if (realAnodeId === 'H') {
            netReactants.push(`${aCoeffStr}H₂(g)`);
            netProducts.push(`${2*aCoeff}H⁺(aq)`);
        } else {
            netReactants.push(`${aCoeffStr}${realAnodeId}(s)`);
            netProducts.push(`${aIonCoeffStr}${realAnodeId}${aVal === 1 ? '⁺' : aVal === 2 ? '²⁺' : '³⁺'}(aq)`);
        }
        
        if (realCathodeId === 'H') {
            netReactants.push(`${2*cCoeff}H⁺(aq)`);
            netProducts.push(`${cCoeffStr}H₂(g)`);
        } else {
            netReactants.push(`${cIonCoeffStr}${realCathodeId}${cVal === 1 ? '⁺' : cVal === 2 ? '²⁺' : '³⁺'}(aq)`);
            netProducts.push(`${cCoeffStr}${realCathodeId}(s)`);
        }
        
        netRxn = `${netReactants.join(' + ')} &rarr; ${netProducts.join(' + ')}`;
        
        // IUPAC Cell Notation
        const leftNotation = realAnodeId === 'H' ? `Pt(s) | H₂(g) | H⁺(aq)` : `${realAnodeId}(s) | ${realAnodeId}${aVal === 1 ? '⁺' : aVal === 2 ? '²⁺' : '³⁺'}(aq)`;
        const rightNotation = realCathodeId === 'H' ? `H⁺(aq) | H₂(g) | Pt(s)` : `${realCathodeId}${cVal === 1 ? '⁺' : cVal === 2 ? '²⁺' : '³⁺'}(aq) | ${realCathodeId}(s)`;
        const iupacNotation = `${leftNotation} || ${rightNotation}`;
        
        document.getElementById('anode-rxn').innerHTML = aRxn;
        document.getElementById('cathode-rxn').innerHTML = cRxn;
        document.getElementById('net-rxn').innerHTML = netRxn;
        document.getElementById('cell-notation-txt').textContent = iupacNotation;
    } else {
        document.getElementById('anode-rxn').textContent = '-';
        document.getElementById('cathode-rxn').textContent = '-';
        document.getElementById('net-rxn').textContent = '-';
        document.getElementById('cell-notation-txt').textContent = 'Short-circuit or identical half-cells';
    }
    
    // Animate moving ions in solutions
    renderIonAnimations('left-ions', realAnodeId, isFlowing);
    renderIonAnimations('right-ions', realCathodeId, isFlowing);
}

function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
}

function renderIonAnimations(containerId, metalId, active) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    if (!active) return;
    
    const symbol = REDUCTION_POTENTIALS[metalId].valency === 1 ? '+' : '²⁺';
    const ions = [`${metalId}${symbol}`, `${metalId}${symbol}`, `NO₃⁻`, `NO₃⁻`];
    
    ions.forEach(ion => {
        const dot = document.createElement('span');
        dot.className = 'ion-dot';
        dot.textContent = ion;
        dot.style.left = `${Math.random() * 80 + 10}%`;
        dot.style.top = `${Math.random() * 60 + 10}%`;
        dot.style.animationDelay = `${Math.random() * 2}s`;
        
        if (ion.includes('⁻')) {
            dot.style.color = 'var(--neon-pink)';
        } else {
            dot.style.color = 'var(--neon-cyan)';
        }
        
        container.appendChild(dot);
    });
}

// Galvanic Challenge generator
const GALVANIC_CHALLENGES = [
    { target: 1.10, desc: "Build a standard cell with potential exactly 1.10 V (Zinc/Copper Daniell Cell)." },
    { target: 1.56, desc: "Build a standard cell with potential exactly 1.56 V." },
    { target: 2.46, desc: "Build a standard cell with potential exactly 2.46 V." },
    { target: 3.17, desc: "Build a standard cell with potential exactly 3.17 V." },
    { target: 0.46, desc: "Build a standard cell with potential exactly 0.46 V." }
];

function generateGalvanicChallenge() {
    const rIdx = Math.floor(Math.random() * GALVANIC_CHALLENGES.length);
    state.galvanic.currentChallenge = GALVANIC_CHALLENGES[rIdx];
    document.getElementById('challenge-desc').innerHTML = `Configure standard half-cells (1.0 M) to achieve a standard cell potential (E°cell) of exactly <strong>${state.galvanic.currentChallenge.target.toFixed(2)} V</strong>.`;
    document.getElementById('challenge-feedback-box').className = 'challenge-feedback';
    document.getElementById('challenge-feedback-box').textContent = '';
}

function verifyGalvanicChallenge() {
    const anodeVal = document.getElementById('anode-metal-select').value;
    const cathodeVal = document.getElementById('cathode-metal-select').value;
    
    const anodeE = REDUCTION_POTENTIALS[anodeVal].E0;
    const cathodeE = REDUCTION_POTENTIALS[cathodeVal].E0;
    
    // Cell voltage calculation standard conditions
    let calculated = cathodeE - anodeE;
    if (calculated < 0) {
        calculated = anodeE - cathodeE;
    }
    
    const feedbackBox = document.getElementById('challenge-feedback-box');
    const target = state.galvanic.currentChallenge.target;
    
    if (Math.abs(calculated - target) < 0.01) {
        feedbackBox.className = 'challenge-feedback feedback-success';
        feedbackBox.textContent = '🎉 Correct! That is the perfect combination!';
        addPoints(50, 'galvanic_master', 'Galvanic Cell Master', '🧪');
    } else {
        feedbackBox.className = 'challenge-feedback feedback-fail';
        feedbackBox.textContent = `❌ Incorrect. Your cell has E°cell = ${calculated.toFixed(2)} V. Try a different pairing.`;
    }
}

// --- 6. NERNST EQUATION EXPLORER ---
let nernstChart = null;

function initNernstExplorer() {
    setupNernstSystem();
}

function setupNernstSystem() {
    const system = document.getElementById('nernst-system-select').value;
    state.nernst.system = system;
    
    // Reset sliders
    document.getElementById('nernst-temp-slider').value = 298;
    document.getElementById('nernst-anode-slider').value = 0;
    document.getElementById('nernst-cathode-slider').value = 0;
    
    calculateNernst();
}

function calculateNernst() {
    const system = state.nernst.system;
    const temp = parseInt(document.getElementById('nernst-temp-slider').value);
    
    // Slider values are logarithmic: concentration = 10^sliderVal
    const anodeSlider = parseFloat(document.getElementById('nernst-anode-slider').value);
    const cathodeSlider = parseFloat(document.getElementById('nernst-cathode-slider').value);
    
    const anodeConc = Math.pow(10, anodeSlider);
    const cathodeConc = Math.pow(10, cathodeSlider);
    
    state.nernst.temp = temp;
    state.nernst.anodeConc = anodeConc;
    state.nernst.cathodeConc = cathodeConc;
    
    // Update textual indicators
    document.getElementById('nernst-temp-val').textContent = `${temp} K`;
    document.getElementById('nernst-temp-c').textContent = `${(temp - 273.15).toFixed(1)}°C`;
    document.getElementById('nernst-anode-conc').textContent = `${anodeConc.toFixed(3)} M`;
    document.getElementById('nernst-cathode-conc').textContent = `${cathodeConc.toFixed(3)} M`;
    
    // Constants
    const R = 8.314;
    const F = 96487;
    
    let E0 = 1.10;
    let n = 2;
    
    if (system === 'Zn-Cu') { E0 = 1.10; n = 2; }
    else if (system === 'Mg-Ag') { E0 = 3.17; n = 2; }
    else if (system === 'Fe-Ni') { E0 = 0.19; n = 2; }
    else if (system === 'Zn-H')  { E0 = 0.76; n = 2; }
    
    // Q calculation: for simplified reactions: Q = Anode / Cathode
    // For Mg-Ag: Mg(s) + 2Ag⁺(aq) -> Mg²⁺(aq) + 2Ag(s) => Q = [Mg²⁺] / [Ag⁺]²
    let Q = 1.0;
    if (system === 'Mg-Ag') {
        Q = anodeConc / (cathodeConc * cathodeConc);
    } else if (system === 'Zn-H') {
        // Zn + 2H+ -> Zn2+ + H2 (assuming partial pressure H2 = 1 bar) => Q = [Zn2+] / [H+]^2
        Q = anodeConc / (cathodeConc * cathodeConc);
    } else {
        Q = anodeConc / cathodeConc;
    }
    
    // Nernst Equation
    const actualPot = E0 - ((R * temp) / (n * F)) * Math.log(Q);
    
    // Gibbs Free Energy Delta G = -nFE (kJ/mol)
    const gibbs = -(n * F * actualPot) / 1000;
    
    // Write out math
    document.getElementById('nernst-q-val').textContent = Q.toFixed(5);
    document.getElementById('nernst-std-pot').textContent = `${E0.toFixed(2)} V`;
    document.getElementById('nernst-act-pot').textContent = `${actualPot.toFixed(3)} V`;
    document.getElementById('nernst-gibbs').textContent = `${gibbs.toFixed(1)} kJ`;
    
    // Draw real-time plot
    drawNernstChart();
}

function drawNernstChart() {
    const canvas = document.getElementById('nernst-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    const W = canvas.width;
    const H = canvas.height;
    
    ctx.clearRect(0, 0, W, H);
    
    // Graph bounds
    const padding = 45;
    const graphW = W - padding * 2;
    const graphH = H - padding * 2;
    
    // X-axis: log(Q) from -4 to +4
    // Y-axis: Potential from E0 - 0.4V to E0 + 0.4V
    let E0 = 1.10;
    let n = 2;
    const system = state.nernst.system;
    if (system === 'Zn-Cu') { E0 = 1.10; n = 2; }
    else if (system === 'Mg-Ag') { E0 = 3.17; n = 2; }
    else if (system === 'Fe-Ni') { E0 = 0.19; n = 2; }
    else if (system === 'Zn-H')  { E0 = 0.76; n = 2; }
    
    const yMin = E0 - 0.3;
    const yMax = E0 + 0.3;
    
    // Draw background grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
        // Vertical grids
        const x = padding + (i / 8) * graphW;
        ctx.beginPath();
        ctx.moveTo(x, padding);
        ctx.lineTo(x, H - padding);
        ctx.stroke();
        
        // Horizontal grids
        const y = padding + (i / 8) * graphH;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(W - padding, y);
        ctx.stroke();
    }
    
    // Draw Axes lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, H - padding);
    ctx.lineTo(W - padding, H - padding);
    ctx.stroke();
    
    // Label Axes
    ctx.fillStyle = 'var(--text-secondary)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    
    // X Labels (log Q)
    for (let i = 0; i <= 8; i += 2) {
        const val = -4 + i;
        const x = padding + (i / 8) * graphW;
        ctx.fillText(val, x, H - padding + 15);
    }
    
    ctx.fillText('log Quotient (log Q)', W / 2, H - 8);
    
    // Y Labels (Voltage)
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
        const val = yMin + (i / 4) * (yMax - yMin);
        const y = H - padding - (i / 4) * graphH;
        ctx.fillText(val.toFixed(2) + 'V', padding - 10, y + 4);
    }
    
    // Draw Nernst potential curve
    const R = 8.314;
    const T = state.nernst.temp;
    const F = 96487;
    
    ctx.strokeStyle = 'var(--neon-cyan)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    let isFirst = true;
    for (let px = 0; px <= graphW; px++) {
        const pctX = px / graphW; // 0 to 1
        const logQ = -4 + pctX * 8; // -4 to +4
        const Q = Math.pow(10, logQ);
        
        // Potential calculation
        const potVal = E0 - ((R * T) / (n * F)) * Math.log(Q);
        
        // Map to Y coordinates
        const pctY = (potVal - yMin) / (yMax - yMin);
        const py = H - padding - pctY * graphH;
        
        if (py >= padding && py <= H - padding) {
            if (isFirst) {
                ctx.moveTo(padding + px, py);
                isFirst = false;
            } else {
                ctx.lineTo(padding + px, py);
            }
        }
    }
    ctx.stroke();
    
    // Standard State Potential dot (Q = 1 => log Q = 0)
    const stdX = padding + 0.5 * graphW; // log Q = 0 is center
    const stdPctY = (E0 - yMin) / (yMax - yMin);
    const stdY = H - padding - stdPctY * graphH;
    
    ctx.fillStyle = 'var(--neon-pink)';
    ctx.beginPath();
    ctx.arc(stdX, stdY, 6, 0, Math.PI * 2);
    ctx.fill();
    
    // Current state potential dot
    // Calculate current Q
    const anodeConc = state.nernst.anodeConc;
    const cathodeConc = state.nernst.cathodeConc;
    let curQ = anodeConc / cathodeConc;
    if (system === 'Mg-Ag' || system === 'Zn-H') {
        curQ = anodeConc / (cathodeConc * cathodeConc);
    }
    
    const curLogQ = Math.log10(curQ);
    const curPctX = (curLogQ + 4) / 8; // map -4..+4 to 0..1
    
    const curPot = E0 - ((R * T) / (n * F)) * Math.log(curQ);
    const curPctY = (curPot - yMin) / (yMax - yMin);
    
    const curX = padding + Math.min(Math.max(curPctX, 0), 1) * graphW;
    const curY = H - padding - Math.min(Math.max(curPctY, 0), 1) * graphH;
    
    // Draw current potential dot with pulsing glow
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'var(--neon-cyan)';
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(curX, curY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0; // reset
}

// --- 7. FARADAY ELECTROLYSIS WORKBENCH ---
function initFaradayWorkbench() {
    setupFaradayPlating();
    generateFaradayMission();
}

function setFaradayMode(mode) {
    state.faraday.mode = mode;
    document.getElementById('btn-faraday-sandbox').classList.toggle('active', mode === 'sandbox');
    document.getElementById('btn-faraday-challenge').classList.toggle('active', mode === 'challenge');
    
    document.getElementById('faraday-sandbox-controls').classList.toggle('active', mode === 'sandbox');
    document.getElementById('faraday-challenge-controls').classList.toggle('active', mode === 'challenge');
    
    resetElectrolysis();
}

function setupFaradayPlating() {
    if (state.faraday.isRunning) return;
    
    const metalId = document.getElementById('plating-sol-select').value;
    const current = parseFloat(document.getElementById('plating-current-slider').value);
    const duration = parseInt(document.getElementById('plating-duration-slider').value);
    
    state.faraday.metal = metalId;
    state.faraday.current = current;
    state.faraday.duration = duration;
    
    document.getElementById('plating-current-val').textContent = `${current.toFixed(1)} A`;
    document.getElementById('plating-duration-val').textContent = `${duration} s`;
    
    // Update colors
    const metalData = FARADAY_METALS[metalId];
    document.getElementById('faraday-anode').style.backgroundColor = metalData.color;
    document.getElementById('faraday-cathode').style.color = '#64748b'; // reset to unplated steel
    document.querySelector('.bath-fluid').style.backgroundColor = metalData.solColor;
    
    const keyLayer = document.getElementById('metal-deposit-layer');
    keyLayer.style.backgroundColor = metalData.color;
    keyLayer.style.opacity = 0;
}

function toggleElectrolysis() {
    if (state.faraday.isRunning) {
        pauseElectrolysis();
    } else {
        startElectrolysis();
    }
}

function startElectrolysis() {
    if (state.faraday.timeElapsed >= state.faraday.duration) {
        resetElectrolysis();
    }
    
    state.faraday.isRunning = true;
    document.getElementById('btn-run-electrolysis').textContent = 'Pause Simulation';
    document.getElementById('btn-run-electrolysis').classList.add('active');
    document.getElementById('dc-light').classList.add('active');
    document.getElementById('dc-current-display').textContent = `${state.faraday.current.toFixed(1)} A`;
    
    // Generate moving ions in the beaker visualizer
    renderPlatingIons(true);
    
    state.faraday.startTime = Date.now() - state.faraday.timeElapsed * 1000;
    state.faraday.animationFrameId = requestAnimationFrame(electrolysisLoop);
}

function pauseElectrolysis() {
    state.faraday.isRunning = false;
    document.getElementById('btn-run-electrolysis').textContent = 'Resume Simulation';
    document.getElementById('btn-run-electrolysis').classList.remove('active');
    document.getElementById('dc-light').classList.remove('active');
    document.getElementById('dc-current-display').textContent = `0.0 A`;
    
    renderPlatingIons(false);
    cancelAnimationFrame(state.faraday.animationFrameId);
}

function resetElectrolysis() {
    pauseElectrolysis();
    document.getElementById('btn-run-electrolysis').textContent = 'Start Electrolysis';
    state.faraday.timeElapsed = 0;
    state.faraday.massDeposited = 0;
    state.faraday.chargePassed = 0;
    
    document.getElementById('plating-charge').textContent = '0.0 C';
    document.getElementById('plating-faradays').textContent = '0.0000 F';
    document.getElementById('plating-timer').textContent = '00:00.0';
    document.getElementById('plating-mass').textContent = '0.0000 g';
    
    const keyLayer = document.getElementById('metal-deposit-layer');
    keyLayer.style.opacity = 0;
    
    setupFaradayPlating();
}

function electrolysisLoop() {
    if (!state.faraday.isRunning) return;
    
    const elapsed = (Date.now() - state.faraday.startTime) / 1000;
    state.faraday.timeElapsed = Math.min(elapsed, state.faraday.duration);
    
    // Compute electrolysis metrics (Faraday's First Law)
    // Q = I * t
    const current = state.faraday.current;
    const metalId = state.faraday.metal;
    const metalData = FARADAY_METALS[metalId];
    
    const Q = current * state.faraday.timeElapsed;
    const faradays = Q / FARADAY_CONST;
    
    // mass = (Molar Mass * Q) / (valency * F)
    const mass = (metalData.molarMass * Q) / (metalData.valency * FARADAY_CONST);
    
    state.faraday.chargePassed = Q;
    state.faraday.massDeposited = mass;
    
    // Update digital displays
    document.getElementById('plating-charge').textContent = `${Q.toFixed(1)} C`;
    document.getElementById('plating-faradays').textContent = `${faradays.toFixed(5)} F`;
    document.getElementById('plating-mass').textContent = `${mass.toFixed(4)} g`;
    
    // Format Timer
    const min = Math.floor(state.faraday.timeElapsed / 60);
    const sec = (state.faraday.timeElapsed % 60).toFixed(1);
    document.getElementById('plating-timer').textContent = `${min.toString().padStart(2, '0')}:${parseFloat(sec) < 10 ? '0' : ''}${sec}`;
    
    // Update visual thickness plating of key
    // Map mass deposited (e.g. up to 1g) to opacity between 0 and 1
    const keyLayer = document.getElementById('metal-deposit-layer');
    const opacity = Math.min(mass / 0.8, 1); // 0.8g is fully plated visual
    keyLayer.style.opacity = opacity;
    
    if (state.faraday.timeElapsed >= state.faraday.duration) {
        pauseElectrolysis();
        if (state.faraday.mode === 'challenge') {
            verifyFaradayMission();
        }
    } else {
        state.faraday.animationFrameId = requestAnimationFrame(electrolysisLoop);
    }
}

function renderPlatingIons(active) {
    const container = document.getElementById('bath-ions');
    container.innerHTML = '';
    if (!active) return;
    
    const metalId = state.faraday.metal;
    const valency = FARADAY_METALS[metalId].valency;
    const ionText = `${metalId}${valency === 1 ? '⁺' : valency === 2 ? '²⁺' : '³⁺'}`;
    
    for (let i = 0; i < 6; i++) {
        const dot = document.createElement('div');
        dot.className = 'bath-ion-dot';
        dot.textContent = ionText;
        dot.style.fontSize = '8px';
        dot.style.fontWeight = 'bold';
        dot.style.color = '#fff';
        dot.style.animationDelay = `${i * 0.4}s`;
        
        // Random horizontal shift inside beaker
        dot.style.left = `${Math.random() * 50 + 20}%`;
        container.appendChild(dot);
    }
}

// Faraday plating missions
const FARADAY_MISSIONS = [
    { targetMass: 0.500, metal: 'Ag', name: 'Silver plating target' },
    { targetMass: 0.250, metal: 'Cu', name: 'Copper plating target' },
    { targetMass: 0.750, metal: 'Au', name: 'Gold plating target' }
];

function generateFaradayMission() {
    const mIdx = Math.floor(Math.random() * FARADAY_MISSIONS.length);
    state.faraday.currentChallenge = FARADAY_MISSIONS[mIdx];
    
    const c = state.faraday.currentChallenge;
    const metalDetails = FARADAY_METALS[c.metal];
    
    document.getElementById('plating-mission-desc').innerHTML = `
        <strong>Mission:</strong> Plate exactly <span class="highlight-val">${c.targetMass.toFixed(3)} g</span> 
        of <strong>${metalDetails.name} (${c.metal})</strong> onto the cathode steel key.<br>
        Calculate the required Current (A) and Time (s) using Faraday's Law:<br>
        <span class="formula">t = (m * n * F) / (M * I)</span><br>
        Adjust sliders, then click "Run Plating Mission".
    `;
    
    // Lock selection to target metal
    state.faraday.metal = c.metal;
    document.getElementById('plating-sol-select').value = c.metal;
    setupFaradayPlating();
    
    document.getElementById('plating-feedback-box').className = 'challenge-feedback';
    document.getElementById('plating-feedback-box').textContent = '';
}

function startFaradayMission() {
    // Read user adjusted values
    const current = parseFloat(document.getElementById('plating-current-slider').value);
    const duration = parseInt(document.getElementById('plating-duration-slider').value);
    
    state.faraday.current = current;
    state.faraday.duration = duration;
    
    resetElectrolysis();
    
    // Run under mission settings
    state.faraday.current = current;
    state.faraday.duration = duration;
    
    startElectrolysis();
}

function verifyFaradayMission() {
    const calculatedMass = state.faraday.massDeposited;
    const targetMass = state.faraday.currentChallenge.targetMass;
    
    const feedbackBox = document.getElementById('plating-feedback-box');
    const percentError = Math.abs((calculatedMass - targetMass) / targetMass) * 100;
    
    if (percentError <= 1.5) { // 1.5% tolerance
        feedbackBox.className = 'challenge-feedback feedback-success';
        feedbackBox.textContent = `🎉 Success! Plated ${calculatedMass.toFixed(4)} g (Error: ${percentError.toFixed(2)}%). Mission Complete!`;
        addPoints(60, 'faraday_plating', 'Faraday Specialist', '⚡');
    } else {
        feedbackBox.className = 'challenge-feedback feedback-fail';
        feedbackBox.textContent = `❌ Plated ${calculatedMass.toFixed(4)} g. Target was ${targetMass.toFixed(3)} g (Error: ${percentError.toFixed(1)}%). Try re-calculating parameters.`;
    }
}

// --- 8. KOHLRAUSCH PUZZLE GAME ---
function initKohlrauschPuzzle() {
    resetLevelWorkspace();
    renderReferenceGuide();
}

function renderReferenceGuide() {
    const tbody = document.getElementById('puzzle-reference-tbody');
    tbody.innerHTML = '';
    
    Object.entries(KOHLRAUSCH_DATA.electrolytes).forEach(([key, obj]) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>&Lambda;°m(${obj.label})</strong></td>
            <td>${obj.value.toFixed(1)}</td>
        `;
        tbody.appendChild(row);
    });
}

function resetLevelWorkspace() {
    const levelIdx = state.kohlrausch.levelIndex;
    const puzzle = KOHLRAUSCH_DATA.puzzles[levelIdx];
    
    document.getElementById('puzzle-level').textContent = puzzle.level;
    document.getElementById('puzzle-target-formula').textContent = puzzle.targetFormula;
    document.getElementById('target-placeholder').textContent = puzzle.targetFormula;
    
    // Clear slots state
    state.kohlrausch.slots = {};
    
    // Generate builder HTML based on level requirement
    const builderSlots = document.querySelector('.builder-slots');
    builderSlots.innerHTML = '';
    
    // Construct slot containers dynamically based on solutionSlots pattern length
    // slots array: ['slot-1', 'op-1', 'slot-2', 'op-2', 'slot-3', 'op-3', 'slot-4', ...]
    puzzle.solutionSlots.forEach((slotType, idx) => {
        if (slotType === '+' || slotType === '-') {
            // Operator slot
            const div = document.createElement('div');
            div.className = 'puzzle-op dropzone';
            div.id = `op-${Math.ceil(idx / 2)}`;
            div.setAttribute('data-slot', `op-${Math.ceil(idx / 2)}`);
            div.textContent = '?';
            builderSlots.appendChild(div);
        } else {
            // Card slot
            const div = document.createElement('div');
            div.className = 'puzzle-slot dropzone';
            div.id = `slot-${Math.floor(idx / 2) + 1}`;
            div.setAttribute('data-slot', `slot-${Math.floor(idx / 2) + 1}`);
            div.textContent = 'Drag here';
            builderSlots.appendChild(div);
        }
    });
    
    // Populate cards deck
    const deckDeck = document.getElementById('deck-electrolytes');
    deckDeck.innerHTML = '';
    
    puzzle.deck.forEach(elecId => {
        const item = KOHLRAUSCH_DATA.electrolytes[elecId];
        const card = document.createElement('div');
        card.className = 'puzzle-card';
        card.draggable = true;
        card.setAttribute('data-type', 'electrolyte');
        card.setAttribute('data-value', elecId);
        card.textContent = `Λ°m(${item.label})`;
        deckDeck.appendChild(card);
    });
    
    // Re-attach drag-drop listeners
    initDragDropListeners();
    
    // Clear feedback and input
    document.getElementById('user-puzzle-calc').value = '';
    document.getElementById('puzzle-feedback-box').className = 'puzzle-feedback';
    document.getElementById('puzzle-feedback-box').textContent = '';
    
    document.getElementById('puzzle-solved-indicator').textContent = `${state.kohlrausch.solvedCount} / 3`;
}

function initDragDropListeners() {
    const cards = document.querySelectorAll('.puzzle-card');
    const dropzones = document.querySelectorAll('.dropzone');
    
    cards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/type', card.getAttribute('data-type'));
            e.dataTransfer.setData('text/value', card.getAttribute('data-value'));
            card.classList.add('dragging');
        });
        
        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
        });
    });
    
    dropzones.forEach(zone => {
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            zone.classList.add('hovered');
        });
        
        zone.addEventListener('dragleave', () => {
            zone.classList.remove('hovered');
        });
        
        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.classList.remove('hovered');
            
            const cardType = e.dataTransfer.getData('text/type');
            const cardValue = e.dataTransfer.getData('text/value');
            const slotId = zone.getAttribute('data-slot');
            
            // Validate: operator in operator slots, electrolyte in electrolyte slots
            const isOpSlot = slotId.startsWith('op');
            if ((isOpSlot && cardType !== 'op') || (!isOpSlot && cardType !== 'electrolyte')) {
                return; // invalid drop
            }
            
            // Set value in state
            state.kohlrausch.slots[slotId] = cardValue;
            
            // Visual feedback inside slot
            if (cardType === 'op') {
                zone.textContent = cardValue;
                zone.classList.add('placed');
            } else {
                const item = KOHLRAUSCH_DATA.electrolytes[cardValue];
                zone.textContent = `Λ°m(${item.label})`;
                zone.classList.add('placed');
            }
        });
        
        // Clicking placed card removes it
        zone.addEventListener('click', () => {
            const slotId = zone.getAttribute('data-slot');
            if (state.kohlrausch.slots[slotId]) {
                state.kohlrausch.slots[slotId] = null;
                zone.classList.remove('placed');
                zone.textContent = slotId.startsWith('op') ? '?' : 'Drag here';
            }
        });
    });
}

function verifyKohlrauschPuzzle() {
    const levelIdx = state.kohlrausch.levelIndex;
    const puzzle = KOHLRAUSCH_DATA.puzzles[levelIdx];
    const feedbackBox = document.getElementById('puzzle-feedback-box');
    
    // 1. Verify placed sequence
    let equationCorrect = true;
    
    // solutionSlots is like: ['CH3COONa', '+', 'HCl', '-', 'NaCl']
    // slots sequence will match slot-1, op-1, slot-2, op-2, slot-3
    const actualOrder = [];
    puzzle.solutionSlots.forEach((type, idx) => {
        if (type === '+' || type === '-') {
            actualOrder.push(state.kohlrausch.slots[`op-${Math.ceil(idx / 2)}`]);
        } else {
            actualOrder.push(state.kohlrausch.slots[`slot-${Math.floor(idx / 2) + 1}`]);
        }
    });
    
    // Check match
    for (let i = 0; i < puzzle.solutionSlots.length; i++) {
        if (actualOrder[i] !== puzzle.solutionSlots[i]) {
            equationCorrect = false;
            break;
        }
    }
    
    if (!equationCorrect) {
        feedbackBox.className = 'puzzle-feedback feedback-fail';
        feedbackBox.textContent = '❌ Equation structure is incorrect. Re-arrange the cards according to Kohlrausch\'s Law.';
        return;
    }
    
    // 2. Verify numerical result
    const userAns = parseFloat(document.getElementById('user-puzzle-calc').value);
    const correctAns = puzzle.answer;
    
    if (isNaN(userAns)) {
        feedbackBox.className = 'puzzle-feedback feedback-fail';
        feedbackBox.textContent = '❌ Please enter your calculated value.';
        return;
    }
    
    if (Math.abs(userAns - correctAns) < 0.2) {
        feedbackBox.className = 'puzzle-feedback feedback-success';
        feedbackBox.textContent = '🎉 Correct equation and math calculation!';
        
        // Progress level
        state.kohlrausch.solvedCount = Math.max(state.kohlrausch.solvedCount, levelIdx + 1);
        
        if (levelIdx < KOHLRAUSCH_DATA.puzzles.length - 1) {
            state.kohlrausch.levelIndex++;
            setTimeout(() => {
                resetLevelWorkspace();
            }, 2500);
        } else {
            addPoints(80, 'kohlrausch_solver', 'Kohlrausch Analyst', '🧩');
        }
        
        document.getElementById('puzzle-solved-indicator').textContent = `${state.kohlrausch.solvedCount} / 3`;
        saveLocalProgress();
    } else {
        feedbackBox.className = 'puzzle-feedback feedback-fail';
        feedbackBox.textContent = `❌ Equation matches, but calculation is incorrect. Correct answer should be close to ${correctAns.toFixed(1)}.`;
    }
}

function resetPuzzleGame() {
    state.kohlrausch.levelIndex = 0;
    state.kohlrausch.solvedCount = 0;
    document.getElementById('puzzle-solved-indicator').textContent = '0 / 3';
    resetLevelWorkspace();
    saveLocalProgress();
    updateGlobalDashboardStats();
}

// --- 9. QUIZ ARENA DATA & LOGIC ---
const QUIZ_QUESTIONS = [
    {
        question: "What is the standard cell potential (E° electrode) of a Standard Hydrogen Electrode (SHE)?",
        options: ["1.00 V", "0.00 V", "-0.76 V", "0.34 V"],
        correctIdx: 1,
        explanation: "By convention, the standard electrode potential of the Standard Hydrogen Electrode (Pt(s) | H₂(g, 1 bar) | H⁺(aq, 1 M)) is taken as exactly 0.00 V."
    },
    {
        question: "In a working Galvanic Cell, at which electrode does oxidation occur, and what is its standard polarity?",
        options: [
            "Cathode, Positive (+)",
            "Cathode, Negative (-)",
            "Anode, Negative (-)",
            "Anode, Positive (+)"
        ],
        correctIdx: 2,
        explanation: "Oxidation always occurs at the anode. In a galvanic cell, the anode releases electrons into the external circuit, making it the negative electrode."
    },
    {
        question: "Which equation correctly relates the standard Gibbs free energy change (ΔG°) and standard cell potential (E°cell)?",
        options: [
            "ΔG° = nFE°cell",
            "ΔG° = -nFE°cell",
            "ΔG° = -RT ln E°cell",
            "ΔG° = -F E°cell"
        ],
        correctIdx: 1,
        explanation: "The thermodynamic relation is ΔG° = -nF E°cell, where n is the number of moles of electrons transferred and F is Faraday's constant (~96,487 C/mol)."
    },
    {
        question: "What happens to the conductivity (specific conductance, κ) and molar conductivity (Λm) of an electrolytic solution upon dilution?",
        options: [
            "Both conductivity and molar conductivity increase.",
            "Both conductivity and molar conductivity decrease.",
            "Conductivity increases, while molar conductivity decreases.",
            "Conductivity decreases, while molar conductivity increases."
        ],
        correctIdx: 3,
        explanation: "Dilution decreases the number of ions per unit volume, decreasing conductivity (κ). However, dilution increases the volume of solution containing one mole of electrolyte, which increases molar conductivity (Λm)."
    },
    {
        question: "According to Kohlrausch's law, the limiting molar conductivity of aluminium sulfate [Al₂(SO₄)₃] is calculated as:",
        options: [
            "Λ°m = λ°(Al³⁺) + λ°(SO₄²⁻)",
            "Λ°m = 2λ°(Al³⁺) + 3λ°(SO₄²⁻)",
            "Λ°m = 3λ°(Al³⁺) + 2λ°(SO₄²⁻)",
            "Λ°m = 6λ°(Al³⁺) + 6λ°(SO₄²⁻)"
        ],
        correctIdx: 1,
        explanation: "Kohlrausch's law of independent migration of ions states that limiting molar conductivity is the sum of limiting molar conductivities of individual ions multiplied by their stoichiometric coefficients: Λ°m = 2λ°(Al³⁺) + 3λ°(SO₄²⁻)."
    },
    {
        question: "How many Faradays (F) of charge are required to reduce 1 mole of Al³⁺ ions to metallic Aluminium?",
        options: ["1 F", "2 F", "3 F", "6 F"],
        correctIdx: 2,
        explanation: "The reduction reaction is Al³⁺ + 3e⁻ → Al(s). Reducing 1 mole of Al³⁺ requires 3 moles of electrons, which is equivalent to 3 Faradays of electrical charge."
    },
    {
        question: "During discharging of a Lead Storage Battery, what are the reactions at the anode and cathode?",
        options: [
            "Pb is oxidized at anode; PbO₂ is reduced at cathode.",
            "PbO₂ is oxidized at anode; Pb is reduced at cathode.",
            "H₂SO₄ is oxidized at anode; H₂O is reduced at cathode.",
            "PbSO₄ is converted into Pb and PbO₂ respectively."
        ],
        correctIdx: 0,
        explanation: "During discharging, Lead (Pb) acts as the anode and is oxidized to PbSO₄. Lead dioxide (PbO₂) acts as the cathode and is reduced to PbSO₄."
    },
    {
        question: "How does galvanizing prevent the corrosion (rusting) of Iron?",
        options: [
            "Zinc forms a thick paint-like layer that blocks air indefinitely.",
            "Zinc acts as a noble metal and does not react with oxygen.",
            "Zinc has a lower reduction potential than Iron, acting as a sacrificial anode.",
            "Zinc has a higher reduction potential, attracting hydrogen ions away from Iron."
        ],
        correctIdx: 2,
        explanation: "Zinc has a lower reduction potential (E° = -0.76 V) compared to Iron (E° = -0.44 V). Zinc oxidizes preferentially, acting as a sacrificial anode even if the coating is scratched."
    },
    {
        question: "Which of the following is a primary cell that maintains a constant voltage of ~1.35 V throughout its operating life?",
        options: ["Dry cell (Leclanché)", "Mercury cell", "Lead storage battery", "Nickel-Cadmium cell"],
        correctIdx: 1,
        explanation: "The Mercury cell maintains a constant voltage of ~1.35 V because its overall reaction (Zn(Hg) + HgO(s) → ZnO(s) + Hg(l)) does not involve any ions in solution whose concentration might change."
    },
    {
        question: "According to the Nernst Equation, if the concentration ratio of anode ions to cathode ions (Q) increases at 298 K, how is the cell potential (Ecell) affected?",
        options: [
            "Ecell will increase.",
            "Ecell will decrease.",
            "Ecell will remain exactly the same.",
            "Ecell becomes exactly zero."
        ],
        correctIdx: 1,
        explanation: "The Nernst equation is Ecell = E°cell - (0.0592/n) * log(Q). If Q increases, the subtracted log(Q) term increases, causing Ecell to decrease."
    }
];

// Initialize state quiz structure
state.quiz = {
    currentIdx: 0,
    score: 0,
    hasAnswered: false
};

function startQuiz() {
    state.quiz.currentIdx = 0;
    state.quiz.score = 0;
    state.quiz.hasAnswered = false;
    
    // Switch screen visibility inside the quiz workspace
    document.getElementById('quiz-start-screen').style.display = 'none';
    document.getElementById('quiz-score-screen').style.display = 'none';
    document.getElementById('quiz-question-screen').style.display = 'block';
    
    showQuizQuestion();
}

function showQuizQuestion() {
    state.quiz.hasAnswered = false;
    const qIdx = state.quiz.currentIdx;
    const qData = QUIZ_QUESTIONS[qIdx];
    
    // Update progress numbers and progress bar width
    document.getElementById('quiz-current-q').textContent = qIdx + 1;
    const progressPct = ((qIdx + 1) / QUIZ_QUESTIONS.length) * 100;
    document.getElementById('quiz-progress-fill').style.width = `${progressPct}%`;
    
    // Display question text
    document.getElementById('quiz-question-text').textContent = qData.question;
    
    // Hide feedback items
    document.getElementById('quiz-explanation').style.display = 'none';
    document.getElementById('btn-quiz-next').style.display = 'none';
    
    // Render option buttons
    const container = document.getElementById('quiz-options-container');
    container.innerHTML = '';
    
    qData.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-option';
        btn.innerHTML = `<span style="color: var(--neon-cyan); margin-right: 8px; font-weight: 700;">${String.fromCharCode(65 + idx)})</span> ${optText}`;
        btn.onclick = () => selectQuizOption(idx);
        container.appendChild(btn);
    });
}

function selectQuizOption(optIdx) {
    if (state.quiz.hasAnswered) return;
    state.quiz.hasAnswered = true;
    
    const qIdx = state.quiz.currentIdx;
    const qData = QUIZ_QUESTIONS[qIdx];
    const correctIdx = qData.correctIdx;
    
    // Add correctness class styling to option buttons
    const optionsButtons = document.querySelectorAll('.quiz-option');
    optionsButtons.forEach((btn, idx) => {
        btn.classList.add('disabled');
        if (idx === correctIdx) {
            btn.classList.add('correct');
        } else if (idx === optIdx) {
            btn.classList.add('incorrect');
        }
    });
    
    // Score increment
    if (optIdx === correctIdx) {
        state.quiz.score++;
    }
    
    // Display explanation
    document.getElementById('quiz-explanation-text').innerHTML = qData.explanation;
    document.getElementById('quiz-explanation').style.display = 'block';
    
    // Show Next Question button
    document.getElementById('btn-quiz-next').style.display = 'inline-block';
}

function nextQuizQuestion() {
    state.quiz.currentIdx++;
    if (state.quiz.currentIdx < QUIZ_QUESTIONS.length) {
        showQuizQuestion();
    } else {
        showQuizScoreScreen();
    }
}

function showQuizScoreScreen() {
    document.getElementById('quiz-question-screen').style.display = 'none';
    document.getElementById('quiz-score-screen').style.display = 'flex';
    
    const score = state.quiz.score;
    const total = QUIZ_QUESTIONS.length;
    const pct = Math.round((score / total) * 100);
    
    document.getElementById('quiz-score-display').textContent = `${score} / ${total}`;
    document.getElementById('quiz-percent-display').textContent = `${pct}%`;
    
    const feedbackText = document.getElementById('quiz-score-feedback');
    const icon = document.getElementById('quiz-score-icon');
    
    if (pct >= 80) {
        feedbackText.innerHTML = `<strong>Incredible!</strong> You scored ${pct}% and mastered NCERT Electrochemistry. You unlocked the <strong>Quiz Champion</strong> badge!`;
        icon.textContent = '🏆';
        addPoints(100, 'quiz_champion', 'Quiz Champion', '🧠');
    } else if (pct >= 50) {
        feedbackText.innerHTML = `Good effort! You scored ${pct}%. Review the NCERT Quick Notes and try again to unlock the Champion badge.`;
        icon.textContent = '🥈';
    } else {
        feedbackText.innerHTML = `You scored ${pct}%. We highly recommend reading the <strong>NCERT Lessons</strong> tab, then retrying to improve your score.`;
        icon.textContent = '📚';
    }
}

