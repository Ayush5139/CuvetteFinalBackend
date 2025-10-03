const express = require('express');
const tracerMiddleware = require("./middleware/tracerMiddleware");
const { connectDB } = require('./config/db');
const  tracerRoute  = require('./Routes/tracerRouter');
const  userroute  = require('./Routes/userroutes');
const { getAllLogs } = require("./Controller/tracerController");
const cors = require('cors')



const app = express();
require('dotenv').config();
const port = process.env.PORT || 5000;
console.log(`Server running on port: ${port}`);

app.use(cors({ origin: "*" }));
app.use(express.json());

app.use('/', tracerRoute);
app.use(tracerMiddleware);
app.use('/api', userroute);
// app.use('/api', bookRoutes);


app.get("/api/hello", (req, res) => {
  res.status(200).json({ message: "Hello World!" });
});

app.listen(port, () => {
    connectDB();
    // getAllLogs();
    // addBooks();
    console.log(`Server is running at http://localhost:${port}`);
});
