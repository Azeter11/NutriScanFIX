const bcrypt = require("bcrypt");

bcrypt.hash("azhar123", 10).then(hash => {
    console.log("HASH:", hash);
});
