
const apiUrl = "/api/assignments";

// Keeps track of which assignment is being edited.
let editingAssignmentId = null;

// Loads assignments from the backend.
async function loadAssignments() {
    const list = document.getElementById("assignmentList");
    const message = document.getElementById("message");

    try {
        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error("Could not load assignments.");
        }

        const assignments = await response.json();
        list.replaceChildren();

        if (assignments.length === 0) {
            message.textContent = "No assignments yet.";
            return;
        }

        message.textContent = "";

        // Create a card for each assignment.
        assignments.forEach(function(assignment) {
            const card = document.createElement("div");
            card.className = "assignment";

            const title = document.createElement("h3");
            title.textContent = assignment.title;

            const course = document.createElement("p");
            course.textContent = "Course: " + assignment.course;

            const deadline = document.createElement("p");
            deadline.textContent = "Deadline: " + assignment.deadline;

            const status = document.createElement("p");
            status.textContent = "Status: " + assignment.status;

            const description = document.createElement("p");
            description.textContent = assignment.description || "";

            // Edit button.
            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.type = "button";

            editButton.addEventListener("click", function() {
                startEditing(assignment);
            });

            // Delete button.
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.addEventListener("click", function() {
                deleteAssignment(assignment.id);
            });

            card.append(
                title,
                course,
                deadline,
                status,
                description,
                editButton,
                deleteButton
            );

            list.appendChild(card);
        });

    } catch (error) {
        message.textContent = "Error loading assignments.";
        console.error(error);
    }
}

// Fills the form with the assignment being edited.
function startEditing(assignment) {
    editingAssignmentId = assignment.id;

    document.getElementById("title").value = assignment.title;
    document.getElementById("course").value = assignment.course;
    document.getElementById("deadline").value = assignment.deadline;
    document.getElementById("description").value = assignment.description || "";
    document.getElementById("status").value = assignment.status;

    document.getElementById("formHeading").textContent = "Edit Assignment";
    document.getElementById("saveButton").textContent = "Save Changes";
    document.getElementById("cancelButton").hidden = false;

    document.getElementById("assignmentForm").scrollIntoView({
        behavior: "smooth"
    });
}

// Returns the form to Add Assignment mode.
function resetForm() {
    document.getElementById("assignmentForm").reset();
    editingAssignmentId = null;

    document.getElementById("formHeading").textContent = "Add an Assignment";
    document.getElementById("saveButton").textContent = "Add Assignment";
    document.getElementById("cancelButton").hidden = true;
}

// Adds a new assignment or updates an existing one.
document.getElementById("assignmentForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const assignment = {
        title: document.getElementById("title").value,
        course: document.getElementById("course").value,
        deadline: document.getElementById("deadline").value,
        description: document.getElementById("description").value,
        status: document.getElementById("status").value
    };

    const isEditing = editingAssignmentId !== null;

    const url = isEditing
        ? apiUrl + "/" + editingAssignmentId
        : apiUrl;

    const method = isEditing ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(assignment)
        });

        if (!response.ok) {
            throw new Error("Could not save assignment.");
        }

        resetForm();
        await loadAssignments();

        if (isEditing) {
            alert("Assignment updated successfully!");
        } else {
            alert("Assignment added successfully!");
        }

    } catch (error) {
        alert("Error saving assignment.");
        console.error(error);
    }
});

// Deletes an assignment after confirmation.
async function deleteAssignment(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this assignment?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(apiUrl + "/" + id, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Could not delete assignment.");
        }

        // Return to Add mode if the deleted assignment was being edited.
        if (editingAssignmentId === id) {
            resetForm();
        }

        await loadAssignments();
        alert("Assignment deleted successfully!");

    } catch (error) {
        alert("Error deleting assignment.");
        console.error(error);
    }
}

// Cancels editing without saving changes.
document.getElementById("cancelButton").addEventListener("click", function() {
    resetForm();
});

// Load assignments when the page opens.
loadAssignments();
