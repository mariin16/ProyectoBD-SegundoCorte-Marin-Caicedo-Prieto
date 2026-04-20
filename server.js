const express = require("express");

const userRoutes = require("./routes/user.routes");
const subjectRoutes = require("./routes/subject.routes");
const activityRoutes = require("./routes/activity.routes");

const PORT = 5000;
const api = express();

api.use(express.json());
api.use(express.static("public"));

api.use("/user", userRoutes);
api.use("/subject", subjectRoutes);
api.use("/activity", activityRoutes);

api.listen(PORT, () => {
    console.log("Server running in http://localhost:5000")
});