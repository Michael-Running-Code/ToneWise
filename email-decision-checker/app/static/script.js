const emailContent = document.getElementById("emailContent");
const draftReply = document.getElementById("draftReply");
const analysisMode = document.getElementById("analysisMode");
const analyzeButton = document.getElementById("analyzeButton");
const statusMessage = document.getElementById("statusMessage");
const resultsSection = document.getElementById("resultsSection");
const replyCheckCard = document.getElementById("replyCheckCard");

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "#b91c1c" : "#374151";
}

function clearResults() {
  document.getElementById("senderObjective").textContent = "";
  document.getElementById("nextStep").textContent = "";
  document.getElementById("urgencyLevel").textContent = "";
  document.getElementById("urgencyReason").textContent = "";
  document.getElementById("consequencesList").innerHTML = "";
  document.getElementById("peopleAffectedList").innerHTML = "";
  document.getElementById("relationshipImpactRisk").textContent = "";
  document.getElementById("relationshipImpactExplanation").textContent = "";
  document.getElementById("suggestedReply").textContent = "";
  document.getElementById("replyToneRisk").textContent = "";
  document.getElementById("replyMissingInformation").textContent = "";
  document.getElementById("replyImproved").textContent = "";
}

function renderList(containerId, items) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function updateUI(result) {
  resultsSection.classList.remove("hidden");
  document.getElementById("senderObjective").textContent = result.sender_objective;
  document.getElementById("nextStep").textContent = result.user_next_step;
  document.getElementById("urgencyLevel").textContent = result.urgency.level;
  document.getElementById("urgencyReason").textContent = result.urgency.reason;
  renderList("consequencesList", [
    `Reply well: ${result.consequences.if_reply_well}`,
    `Reply poorly: ${result.consequences.if_reply_poorly}`,
    `Delay: ${result.consequences.if_delay}`,
    `Ignore: ${result.consequences.if_ignore}`,
  ]);
  renderList("peopleAffectedList", result.people_affected || []);
  document.getElementById("relationshipImpactRisk").textContent = result.relationship_impact.risk_level;
  document.getElementById("relationshipImpactExplanation").textContent = result.relationship_impact.explanation;
  document.getElementById("suggestedReply").textContent = result.suggested_reply;

  if (analysisMode.value === "reply_check") {
    replyCheckCard.classList.remove("hidden");
    document.getElementById("replyToneRisk").textContent = result.reply_check.tone_risk;
    document.getElementById("replyMissingInformation").textContent = result.reply_check.missing_information;
    document.getElementById("replyImproved").textContent = result.reply_check.improved_reply;
  } else {
    replyCheckCard.classList.add("hidden");
  }
}

async function handleAnalyze() {
  const emailValue = emailContent.value.trim();
  const draftValue = draftReply.value.trim();
  const modeValue = analysisMode.value;

  if (!emailValue) {
    setStatus("Please paste the email content before analyzing.", true);
    return;
  }

  clearResults();
  setStatus("Analyzing...", false);
  analyzeButton.disabled = true;
  analyzeButton.textContent = "Analyzing...";

  try {
    const response = await fetch("/api/analyze-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email_content: emailValue,
        draft_reply: draftValue || undefined,
        analysis_mode: modeValue,
      }),
    });

    if (!response.ok) {
      const errorPayload = await response.json();
      throw new Error(errorPayload.detail || "Analysis failed");
    }

    const result = await response.json();
    updateUI(result);
    setStatus("Analysis complete.", false);
  } catch (error) {
    setStatus(error.message || "Unable to analyze email.", true);
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.textContent = "Analyze email";
  }
}

analyzeButton.addEventListener("click", handleAnalyze);
