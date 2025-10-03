async function test(req, res) {
    res.status(200).json({ message: "Test From User" });
}

module.exports = {test}