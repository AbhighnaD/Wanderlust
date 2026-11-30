require("dotenv").config({ path: "../.env" });

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

main().then(()=>{
    console.log("connected to db");
}).catch(err=>{
    console.log(err);
})
async function main(){
    await mongoose.connect(MONGO_URL);
}
const initDB = async () => {
    try {
        const updatedData = await Promise.all(
            initData.data.map(async (obj) => {
                const response = await geocodingClient
                    .forwardGeocode({
                        query: `${obj.location}, ${obj.country}`,
                        limit: 1
                    })
                    .send();

                if (!response.body.features.length) {
                    throw new Error(
                        `Location not found: ${obj.location}, ${obj.country}`
                    );
                }

                return {
                    ...obj,
                    image: obj.image.url,
                    owner: "6ad1e163a7370322a7c57dfe",
                    geometry: response.body.features[0].geometry
                };
            })
        );

        // Delete only after all locations are successfully geocoded
        await Listing.deleteMany({});
        await Listing.insertMany(updatedData);

        console.log("data initialised");
    } catch (err) {
        console.log(err);
    } finally {
        await mongoose.connection.close();
    }
};

initDB();