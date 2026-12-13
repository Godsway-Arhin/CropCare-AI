
// ============================================
// CROPCARE AI - CHAT INTERFACE
// ============================================

// ============================================
// MOBILE SIDEBAR CONTROLS
// ============================================

const menuButton = document.getElementById("menuButton");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function openSidebar() {
    if (window.innerWidth > 700) return;

    document.body.classList.add("sidebar-open");

    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close sidebar");
    sidebarOverlay.setAttribute("aria-hidden", "false");
}

function closeSidebar() {
    document.body.classList.remove("sidebar-open");

    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open sidebar");
    sidebarOverlay.setAttribute("aria-hidden", "true");
}

function toggleSidebar() {
    if (document.body.classList.contains("sidebar-open")) {
        closeSidebar();
    } else {
        openSidebar();
    }
}

menuButton.addEventListener("click", toggleSidebar);

sidebarOverlay.addEventListener("click", closeSidebar);

// Close sidebar with Escape key.
document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

// Close the mobile drawer when returning to desktop size.
window.addEventListener("resize", () => {
    if (window.innerWidth > 700) {
        closeSidebar();
    }
});

// ============================================
// CHAT ELEMENTS
// ============================================

const cameraInput = document.getElementById("cameraInput");
const imageInput = document.getElementById("imageInput");

const cameraButton = document.getElementById("cameraButton");
const attachButton = document.getElementById("attachButton");
const sendButton = document.getElementById("sendButton");

const messageInput = document.getElementById("messageInput");
const previewArea = document.getElementById("previewArea");
const selectedPreview = document.getElementById("selectedPreview");
const selectedFileName = document.getElementById("selectedFileName");
const removeImageButton = document.getElementById("removeImage");

const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const typingIndicator = document.getElementById("typingIndicator");
const newChatButton = document.getElementById("newChatButton");

let selectedImage = null;
let previewURL = null;
let isBusy = false;

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

// ============================================
// DISEASE INFORMATION
// ============================================

const diseaseInformation = {
    Healthy: {
        title: "Healthy Maize Leaf",
        description:
            "The AI model has identified this leaf as likely healthy. " +
            "A healthy maize leaf is generally green and does not show " +
            "clear signs of disease spots or unusual damage.",

        causes:
            "No obvious disease symptoms were identified in the uploaded image.",

        effects:
            "The leaf appears to have no clear disease symptoms. " +
            "However, other parts of the plant may still need inspection.",

        action: [
            "Continue monitoring your maize plants regularly.",
            "Provide adequate water and nutrients.",
            "Keep weeds under control.",
            "Inspect the underside of leaves for pests or unusual marks."
        ],

        prevention: [
            "Plant good-quality maize seeds.",
            "Maintain proper spacing between plants.",
            "Practise good farm sanitation.",
            "Monitor your farm regularly."
        ]
    },

    Common_Rust: {
        title: "Maize Common Rust",
        description:
            "Common Rust is a fungal disease that affects maize leaves. " +
            "It usually appears as small reddish-brown or rust-coloured " +
            "raised spots on the leaf surface. As the disease develops, " +
            "more spots may appear and spread across the leaves.",

        causes:
            "It is caused by the fungus Puccinia sorghi. Its spores can " +
            "spread through the wind. Moist conditions and suitable " +
            "temperatures can encourage the disease.",

        effects:
            "Severe infection can damage leaf tissue and reduce the " +
            "plant's ability to produce food through photosynthesis. " +
            "This may contribute to reduced crop yield.",

        action: [
            "Inspect other maize plants for similar rust-coloured spots.",
            "Monitor whether the spots are spreading to new leaves.",
            "Remove heavily infected plant material where practical.",
            "Ask an agricultural extension officer about suitable control measures.",
            "Use recommended disease-control products only with proper guidance."
        ],

        prevention: [
            "Plant resistant maize varieties where available.",
            "Maintain proper spacing between maize plants.",
            "Practise crop rotation.",
            "Keep the farm free from volunteer maize plants.",
            "Inspect your farm regularly for early signs of infection."
        ]
    },

    Gray_Leaf_Spot: {
        title: "Maize Gray Leaf Spot",
        description:
            "Gray Leaf Spot is a fungal disease that mainly affects maize " +
            "leaves. It often produces long, narrow, rectangular grey or " +
            "brown lesions that follow the direction of the leaf veins.",

        causes:
            "It is caused by fungi in the Cercospora group, especially " +
            "Cercospora zeae-maydis and related species. The disease can " +
            "develop in warm, humid conditions, particularly where infected " +
            "crop residue remains in the field.",

        effects:
            "As the lesions increase, more leaf tissue can become damaged. " +
            "Severe infection may reduce photosynthesis and affect grain development.",

        action: [
            "Inspect nearby maize plants for similar rectangular lesions.",
            "Monitor the lower and upper leaves for spreading symptoms.",
            "Improve air movement through suitable plant spacing.",
            "Discuss severe infections with an agricultural extension officer.",
            "Follow locally recommended disease-management advice."
        ],

        prevention: [
            "Use resistant maize varieties where available.",
            "Practise crop rotation.",
            "Manage infected crop residues appropriately.",
            "Avoid overcrowding maize plants.",
            "Check plants regularly, especially during humid periods."
        ]
    },

    Northern_Leaf_Blight: {
        title: "Maize Northern Leaf Blight",
        description:
            "Northern Leaf Blight is a fungal disease of maize. It commonly " +
            "causes long, cigar-shaped greyish-green or brown lesions on " +
            "the leaves. These lesions may become larger as the infection progresses.",

        causes:
            "It is caused by the fungus Exserohilum turcicum. Spores can " +
            "spread through wind and rain splash. Moist conditions can " +
            "encourage the disease.",

        effects:
            "Severe infection can destroy large areas of leaf tissue, " +
            "reduce photosynthesis and contribute to poor grain development.",

        action: [
            "Inspect other plants for long, cigar-shaped leaf lesions.",
            "Monitor how quickly the symptoms are spreading.",
            "Remove badly infected plant material where practical.",
            "Seek advice from an agricultural extension officer.",
            "Use only locally recommended control measures."
        ],

        prevention: [
            "Plant resistant varieties where available.",
            "Practise crop rotation.",
            "Manage infected crop residues.",
            "Maintain proper spacing between plants.",
            "Inspect your farm regularly."
        ]
    }
};

// ============================================
// IMAGE SELECTION
// ============================================

cameraButton.addEventListener("click", () => {
    if (!isBusy) {
        cameraInput.click();
    }
});

attachButton.addEventListener("click", () => {
    if (!isBusy) {
        imageInput.click();
    }
});

cameraInput.addEventListener("change", event => {
    handleImageSelection(event.target.files[0]);
    cameraInput.value = "";
});

imageInput.addEventListener("change", event => {
    handleImageSelection(event.target.files[0]);
    imageInput.value = "";
});

function handleImageSelection(file) {
    if (!file) return;

    if (!allowedTypes.includes(file.type)) {
        alert("Please select a JPG, PNG or WEBP image.");
        return;
    }

    if (file.size > MAX_FILE_SIZE) {
        alert("Image is too large. Maximum size is 10 MB.");
        return;
    }

    clearSelection();

    selectedImage = file;
    previewURL = URL.createObjectURL(file);

    selectedPreview.src = previewURL;
    selectedFileName.textContent = file.name;

    previewArea.hidden = false;

    updateSendButton();
}

function clearSelection() {
    selectedImage = null;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }

    selectedPreview.removeAttribute("src");
    selectedFileName.textContent = "";
    previewArea.hidden = true;

    updateSendButton();
}

removeImageButton.addEventListener("click", clearSelection);

// ============================================
// MESSAGE INPUT
// ============================================

messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";

    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 130) + "px";

    updateSendButton();
});

messageInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();

        if (!sendButton.disabled) {
            sendMessage();
        }
    }
});

function updateSendButton() {
    const hasText = messageInput.value.trim().length > 0;
    const hasImage = selectedImage !== null;

    sendButton.disabled = isBusy || (!hasText && !hasImage);
    cameraButton.disabled = isBusy;
    attachButton.disabled = isBusy;
    messageInput.disabled = isBusy;
}

// ============================================
// CHAT MESSAGE DISPLAY
// ============================================

function createMessageElement(className) {
    const element = document.createElement("div");
    element.className = className;
    return element;
}

function addUserMessage(text, image) {
    const message = createMessageElement("user-message");

    if (text) {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        message.appendChild(paragraph);
    }

    if (image) {
        const imageElement = document.createElement("img");

        imageElement.className = "chat-image";
        imageElement.alt = "Uploaded crop leaf";

        const imageURL = URL.createObjectURL(image);
        imageElement.src = imageURL;

        imageElement.addEventListener("load", () => {
            URL.revokeObjectURL(imageURL);
        }, { once: true });

        message.appendChild(imageElement);
    }

    messages.appendChild(message);
    scrollToBottom();
}

function addAIMessage() {
    const message = createMessageElement("ai-message");

    const heading = document.createElement("strong");
    heading.textContent = "✳ CropCare AI";

    message.appendChild(heading);

    const content = document.createElement("div");
    content.className = "ai-message-content";

    message.appendChild(content);
    messages.appendChild(message);

    return content;
}

function addErrorMessage(error) {
    const content = addAIMessage();

    const paragraph = document.createElement("p");
    paragraph.textContent = error;

    content.appendChild(paragraph);
    scrollToBottom();
}

function addSection(parent, headingText, bodyText) {
    const section = document.createElement("section");
    section.className = "report-section";

    const heading = document.createElement("h3");
    heading.textContent = headingText;

    const paragraph = document.createElement("p");
    paragraph.textContent = bodyText;

    section.appendChild(heading);
    section.appendChild(paragraph);

    parent.appendChild(section);
}

function addListSection(parent, headingText, items) {
    const section = document.createElement("section");
    section.className = "report-section";

    const heading = document.createElement("h3");
    heading.textContent = headingText;

    const list = document.createElement("ul");

    items.forEach(item => {
        const listItem = document.createElement("li");
        listItem.textContent = item;
        list.appendChild(listItem);
    });

    section.appendChild(heading);
    section.appendChild(list);

    parent.appendChild(section);
}

// ============================================
// DISEASE REPORT
// ============================================

function addAIResponse(data) {
    const content = addAIMessage();

    const report = diseaseInformation[data.prediction];

    if (!report) {
        const heading = document.createElement("h2");
        heading.textContent = "Analysis result";

        const paragraph = document.createElement("p");
        paragraph.textContent =
            "The model identified: " + data.prediction;

        content.appendChild(heading);
        content.appendChild(paragraph);

        return;
    }

    const title = document.createElement("h2");
    title.textContent = report.title;

    content.appendChild(title);

    const confidence = document.createElement("p");
    confidence.className = "confidence-text";
    confidence.textContent =
        "Model prediction score: " + data.confidence + "%";

    content.appendChild(confidence);

    addSection(
        content,
        "1. What is this condition?",
        report.description
    );

    addSection(
        content,
        "2. What causes it?",
        report.causes
    );

    addSection(
        content,
        "3. What can happen to the crop?",
        report.effects
    );

    addListSection(
        content,
        "4. What should the farmer do?",
        report.action
    );

    addListSection(
        content,
        "5. How can it be prevented?",
        report.prevention
    );

    const disclaimer = document.createElement("p");
    disclaimer.className = "report-disclaimer";

    disclaimer.textContent =
        "Important: This is an AI prediction, not a confirmed diagnosis. " +
        "Other crop problems can produce similar symptoms. " +
        "Consult an agricultural extension officer before making treatment decisions.";

    content.appendChild(disclaimer);

    scrollToBottom();
}

// ============================================
// SEND MESSAGE TO FLASK
// ============================================

sendButton.addEventListener("click", sendMessage);

async function sendMessage() {
    if (isBusy) return;

    const text = messageInput.value.trim();
    const image = selectedImage;

    if (!text && !image) return;

    welcome.hidden = true;

    addUserMessage(text, image);

    const formData = new FormData();

    if (image) {
        formData.append("image", image);
    }

    formData.append("message", text);

    // Clear the composer after preserving the image reference.
    messageInput.value = "";
    messageInput.style.height = "auto";

    clearSelection();

    isBusy = true;
    updateSendButton();

    typingIndicator.hidden = false;
    scrollToBottom();

    try {
        const response = await fetch("/predict", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Something went wrong. Please try again."
            );
        }

        if (data.prediction) {
            addAIResponse(data);
        } else if (data.reply) {
            const content = addAIMessage();

            const paragraph = document.createElement("p");
            paragraph.textContent = data.reply;

            content.appendChild(paragraph);
        } else {
            addErrorMessage(
                "I received your message, but could not prepare a response."
            );
        }

    } catch (error) {
        addErrorMessage(
            error.message || "Unable to contact CropCare AI. Please try again."
        );

    } finally {
        typingIndicator.hidden = true;
        isBusy = false;
        updateSendButton();
        scrollToBottom();
    }
}

// ============================================
// NEW CONVERSATION
// ============================================

newChatButton.addEventListener("click", () => {
    if (isBusy) return;

    messages.innerHTML = "";

    clearSelection();

    messageInput.value = "";
    messageInput.style.height = "auto";

    welcome.hidden = false;

    // Close the mobile sidebar after starting a new chat.
    closeSidebar();

    updateSendButton();

    // Return the chat area to the top.
    document.getElementById("chatArea").scrollTop = 0;
});

// ============================================
// SCROLL CHAT TO BOTTOM
// ============================================

function scrollToBottom() {
    const chatArea = document.getElementById("chatArea");

    requestAnimationFrame(() => {
        chatArea.scrollTop = chatArea.scrollHeight;
    });
}

// ============================================
// INITIAL STATE
// ============================================

closeSidebar();
updateSendButton();
