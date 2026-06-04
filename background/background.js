let _activeTabId = null;

function notify(type, message) {
  if (_activeTabId !== null) {
    chrome.tabs
      .sendMessage(_activeTabId, {
        type: "STASH_TOAST",
        toastType: type,
        message,
      })
      .catch(() => {});
  }
}

function toBase64(str) {
  return btoa(
    Array.from(new TextEncoder().encode(str))
      .map((b) => String.fromCharCode(b))
      .join(""),
  );
}

const LANGUAGE_EXT = {
  C: "c",
  "C++": "cpp",
  "C++11": "cpp",
  "C++14": "cpp",
  "C++17": "cpp",
  "C++20": "cpp",
  Java: "java",
  "Java 21": "java",
  Python2: "py",
  Python3: "py",
  PyPy2: "py",
  PyPy3: "py",
  JavaScript: "js",
  "Node.js": "js",
  Go: "go",
  Rust: "rs",
  Kotlin: "kt",
  "C#": "cs",
  Pascal: "pas",
  Ruby: "rb",
  Scala: "scala",
  Swift: "swift",
};

function getExt(language) {
  for (const [key, ext] of Object.entries(LANGUAGE_EXT)) {
    if (language.toLowerCase().includes(key.toLowerCase())) return ext;
  }
  return "txt";
}

async function getConfig() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      ["githubToken", "githubRepo", "githubUsername"],
      resolve,
    );
  });
}

async function getFileSHA(token, username, repo, path) {
  const res = await fetch(
    `https://api.github.com/repos/${username}/${repo}/contents/${path}`,
    {
      headers: {
        Authorization: `token ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    },
  );
  if (res.status === 404) return null;
  const data = await res.json();
  return data.sha || null;
}

async function pushToGitHub({ problemName, language, code }) {
  const { githubToken, githubRepo, githubUsername } = await getConfig();
  if (!githubToken || !githubRepo || !githubUsername) {
    notify("error", "Stash not configured");
    return;
  }

  const ext = getExt(language);
  const filePath = `${problemName}/Solution.${ext}`;
  const sha = await getFileSHA(
    githubToken,
    githubUsername,
    githubRepo,
    filePath,
  );

  const res = await fetch(
    `https://api.github.com/repos/${githubUsername}/${githubRepo}/contents/${encodeURIComponent(filePath)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `token ${githubToken}`,
        Accept: "application/vnd.github.v3+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: `solve: ${problemName}`,
        content: toBase64(code),
        ...(sha && { sha }),
      }),
    },
  );

  if (res.ok) {
    await updateReadme({
      githubToken,
      githubUsername,
      githubRepo,
      problemName,
      language,
    });
  } else {
    const err = await res.json();
    notify("error", `push failed: ${err.message || "unknown error"}`);
  }
}

const SECTIONS = {
  "Introductory Problems": 19,
  "Sorting and Searching": 35,
  "Dynamic Programming": 19,
  "Graph Algorithms": 36,
  "Range Queries": 19,
  "Tree Algorithms": 16,
  Mathematics: 31,
  "String Algorithms": 17,
  Geometry: 7,
  "Advanced Techniques": 24,
};

const PROBLEM_SECTION_MAP = {
  "Weird Algorithm": "Introductory Problems",
  "Missing Number": "Introductory Problems",
  Repetitions: "Introductory Problems",
  "Increasing Array": "Introductory Problems",
  Permutations: "Introductory Problems",
  "Number Spiral": "Introductory Problems",
  "Two Knights": "Introductory Problems",
  "Two Sets": "Introductory Problems",
  "Bit Strings": "Introductory Problems",
  "Trailing Zeros": "Introductory Problems",
  "Coin Piles": "Introductory Problems",
  "Palindrome Reorder": "Introductory Problems",
  "Gray Code": "Introductory Problems",
  "Tower of Hanoi": "Introductory Problems",
  "Creating Strings": "Introductory Problems",
  "Apple Division": "Introductory Problems",
  "Chessboard and Queens": "Introductory Problems",
  "Digit Queries": "Introductory Problems",
  "Grid Paths": "Introductory Problems",
  "Distinct Numbers": "Sorting and Searching",
  Apartments: "Sorting and Searching",
  "Ferris Wheel": "Sorting and Searching",
  "Concert Tickets": "Sorting and Searching",
  "Restaurant Customers": "Sorting and Searching",
  "Movie Festival": "Sorting and Searching",
  "Sum of Two Values": "Sorting and Searching",
  "Maximum Subarray Sum": "Sorting and Searching",
  "Stick Lengths": "Sorting and Searching",
  "Missing Coin Sum": "Sorting and Searching",
  "Collecting Numbers": "Sorting and Searching",
  "Collecting Numbers II": "Sorting and Searching",
  Playlist: "Sorting and Searching",
  Towers: "Sorting and Searching",
  "Traffic Lights": "Sorting and Searching",
  "Josephus Problem I": "Sorting and Searching",
  "Josephus Problem II": "Sorting and Searching",
  "Nested Ranges Check": "Sorting and Searching",
  "Nested Ranges Count": "Sorting and Searching",
  "Room Allocation": "Sorting and Searching",
  "Factory Machines": "Sorting and Searching",
  "Tasks and Deadlines": "Sorting and Searching",
  "Reading Books": "Sorting and Searching",
  "Sum of Three Values": "Sorting and Searching",
  "Sum of Four Values": "Sorting and Searching",
  "Nearest Smaller Values": "Sorting and Searching",
  "Subarray Sums I": "Sorting and Searching",
  "Subarray Sums II": "Sorting and Searching",
  "Subarray Divisibility": "Sorting and Searching",
  "Subarray Distinct Values": "Sorting and Searching",
  "Array Division": "Sorting and Searching",
  "Sliding Median": "Sorting and Searching",
  "Sliding Cost": "Sorting and Searching",
  "Movie Festival II": "Sorting and Searching",
  "Maximum Subarray Sum II": "Sorting and Searching",
  "Dice Combinations": "Dynamic Programming",
  "Minimizing Coins": "Dynamic Programming",
  "Coin Combinations I": "Dynamic Programming",
  "Coin Combinations II": "Dynamic Programming",
  "Removing Digits": "Dynamic Programming",
  "Grid Paths DP": "Dynamic Programming",
  "Book Shop": "Dynamic Programming",
  "Array Description": "Dynamic Programming",
  "Counting Towers": "Dynamic Programming",
  "Edit Distance": "Dynamic Programming",
  "Rectangle Cutting": "Dynamic Programming",
  "Money Sums": "Dynamic Programming",
  "Removal Game": "Dynamic Programming",
  "Two Sets II": "Dynamic Programming",
  "Increasing Subsequence": "Dynamic Programming",
  Projects: "Dynamic Programming",
  "Elevator Rides": "Dynamic Programming",
  "Counting Tilings": "Dynamic Programming",
  "Counting Numbers": "Dynamic Programming",
  "Counting Rooms": "Graph Algorithms",
  Labyrinth: "Graph Algorithms",
  "Building Roads": "Graph Algorithms",
  "Message Route": "Graph Algorithms",
  "Building Teams": "Graph Algorithms",
  "Round Trip": "Graph Algorithms",
  Monsters: "Graph Algorithms",
  "Shortest Routes I": "Graph Algorithms",
  "Shortest Routes II": "Graph Algorithms",
  "High Score": "Graph Algorithms",
  "Flight Discount": "Graph Algorithms",
  "Cycle Finding": "Graph Algorithms",
  "Flight Routes": "Graph Algorithms",
  "Round Trip II": "Graph Algorithms",
  "Course Schedule": "Graph Algorithms",
  "Longest Flight Route": "Graph Algorithms",
  "Game Routes": "Graph Algorithms",
  Investigation: "Graph Algorithms",
  "Planets Queries I": "Graph Algorithms",
  "Planets Queries II": "Graph Algorithms",
  "Planets Cycles": "Graph Algorithms",
  "Road Reparation": "Graph Algorithms",
  "Road Construction": "Graph Algorithms",
  "School Dance": "Graph Algorithms",
  "Teleporters Path": "Graph Algorithms",
  "Hamiltonian Flights": "Graph Algorithms",
  "Knight's Tour": "Graph Algorithms",
  "Mail Delivery": "Graph Algorithms",
  "De Bruijn Sequence": "Graph Algorithms",
  Bitmap: "Graph Algorithms",
  Stations: "Graph Algorithms",
  "Police Chase": "Graph Algorithms",
  Pipeline: "Graph Algorithms",
  "Download Speed": "Graph Algorithms",
  "New Flight Routes": "Graph Algorithms",
};

async function fetchReadme(token, username, repo) {
  const res = await fetch(
    `https://api.github.com/repos/${username}/${repo}/contents/README.md`,
    {
      headers: {
        Authorization: `token ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    },
  );
  if (!res.ok) return null;
  const data = await res.json();
  const raw = atob(data.content.replace(/\n/g, ""));
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  return { sha: data.sha, content: new TextDecoder("utf-8").decode(bytes) };
}

function parseProgress(readmeContent) {
  const progress = {};
  const lines = readmeContent.split("\n");
  let inTable = false;

  for (const line of lines) {
    if (line.includes("| Section") || line.includes("| ---")) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (!line.startsWith("|")) {
      inTable = false;
      continue;
    }

    const cells = line
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
    if (cells.length < 2) continue;
    const section = cells[0].replace(/\*\*/g, "").trim();
    const solved = parseInt(cells[1].replace(/\*\*/g, "").trim(), 10);
    if (!isNaN(solved) && section !== "Total") progress[section] = solved;
  }
  return progress;
}

function buildProgressTable(progress) {
  const rows = Object.entries(SECTIONS).map(
    ([section, total]) =>
      `| ${section} | ${progress[section] || 0} | ${total} |`,
  );
  const totalSolved = Object.values(progress).reduce((a, b) => a + b, 0);
  const totalProblems = Object.values(SECTIONS).reduce((a, b) => a + b, 0);

  return [
    "| Section | Solved | Total |",
    "| --------------------- | ------ | ------- |",
    ...rows,
    `| **Total** | **${totalSolved}** | **${totalProblems}** |`,
  ].join("\n");
}

function replaceProgressTable(readmeContent, newTable) {
  const re =
    /\|[ ]*Section[ ]*\|[ ]*Solved[ ]*\|[ ]*Total[ ]*\|[\s\S]*?\|[^|]*\*\*Total\*\*[^|]*\|[^\n]*\n/;
  return readmeContent.replace(re, newTable + "\n");
}

async function updateReadme({
  githubToken,
  githubUsername,
  githubRepo,
  problemName,
  language,
}) {
  const readme = await fetchReadme(githubToken, githubUsername, githubRepo);
  if (!readme) {
    notify("error", "could not fetch README");
    return;
  }

  const section = PROBLEM_SECTION_MAP[problemName];
  const storageKey = `solved_${problemName}`;
  const existing = await new Promise((r) =>
    chrome.storage.local.get([storageKey], r),
  );
  const progress = parseProgress(readme.content);

  if (section && !existing[storageKey]) {
    progress[section] = (progress[section] || 0) + 1;
    await new Promise((r) =>
      chrome.storage.local.set({ [storageKey]: true }, r),
    );
  }

  const updatedContent = replaceProgressTable(
    readme.content,
    buildProgressTable(progress),
  );

  const res = await fetch(
    `https://api.github.com/repos/${githubUsername}/${githubRepo}/contents/README.md`,
    {
      method: "PUT",
      headers: {
        Authorization: `token ${githubToken}`,
        Accept: "application/vnd.github.v3+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: `update: ${problemName}`,
        content: toBase64(updatedContent),
        sha: readme.sha,
      }),
    },
  );

  if (res.ok) {
    notify("success", `${problemName} stashed (${language})`);
  } else {
    const err = await res.json();
    notify("error", `readme update failed: ${err.message || "unknown"}`);
  }
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === "STASH_SUBMISSION") {
    _activeTabId = sender.tab ? sender.tab.id : null;
    pushToGitHub(message.payload);
  }
});
