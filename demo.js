
const dns = require('node:dns/promises');
dns.setServers(['1.1.1.1', '8.8.8.8']);

const { MongoClient } = require('mongodb');


async function listDatabases(client) {
    const databasesList = await client.db().admin().listDatabases();
    console.log("Databases:");
    databasesList.databases.forEach(db => console.log(`- ${db.name}`));
}


async function createListing(client, newListing) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .insertOne(newListing);
    console.log(`New listing created with id: ${result.insertedId}`);
}


async function createMultipleListings(client, newListings) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .insertMany(newListings);
    console.log(`${result.insertedCount} new listings created with the following id(s):`);
    console.log(result.insertedIds);
}


async function findOneListingByName(client, nameOfListing) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .findOne({ name: nameOfListing });
    if (result) {
        console.log(`\nFound a listing with the name '${nameOfListing}':`);
        console.log(result);
    } else {
        console.log(`\nNo listing found with the name '${nameOfListing}'`);
    }
}


async function findListingsWithMinimumBedroomsBathroomsAndMostRecentReviews(
    client,
    { minimumNumberOfBedrooms = 0, minimumNumberOfBathrooms = 0, maximumNumberOfResults = 5 } = {}
) {
    const cursor = client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .find({
            bedrooms: { $gte: minimumNumberOfBedrooms },
            bathrooms: { $gte: minimumNumberOfBathrooms }
        })
        .sort({ last_review: -1 })
        .limit(maximumNumberOfResults);

    const results = await cursor.toArray();

    if (results.length > 0) {
        console.log(`\nFound ${results.length} listing(s) with at least ${minimumNumberOfBedrooms} bedroom(s) and ${minimumNumberOfBathrooms} bathroom(s):`);
        results.forEach((result, i) => {
            const reviewDate = result.last_review ? new Date(result.last_review).toDateString() : 'No reviews yet';
            console.log(`\n${i + 1}. name: ${result.name}`);
            console.log(`   _id: ${result._id}`);
            console.log(`   bedrooms: ${result.bedrooms}`);
            console.log(`   bathrooms: ${result.bathrooms}`);
            console.log(`   most recent review date: ${reviewDate}`);
        });
    } else {
        console.log(`\nNo listings found with at least ${minimumNumberOfBedrooms} bedroom(s) and ${minimumNumberOfBathrooms} bathroom(s).`);
    }
}


async function updateListingByName(client, nameOfListing, updatedFields) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .updateOne(
            { name: nameOfListing },
            { $set: updatedFields }
        );
    console.log(`${result.matchedCount} document(s) matched the query criteria.`);
    console.log(`${result.modifiedCount} document(s) was/were updated.`);
}

async function upsertListingByName(client, nameOfListing, updatedFields) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .updateOne(
            { name: nameOfListing },
            { $set: updatedFields },
            { upsert: true }
        );
    console.log(`${result.matchedCount} document(s) matched the query criteria.`);
    if (result.upsertedCount > 0) {
        console.log(`One document was inserted with the id ${result.upsertedId}`);
    } else {
        console.log(`${result.modifiedCount} document(s) was/were updated.`);
    }
}

async function updateAllListingsToHavePropertyType(client) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .updateMany(
            { property_type: { $exists: false } },
            { $set: { property_type: "Unknown" } }
        );
    console.log(`${result.matchedCount} document(s) matched the query criteria.`);
    console.log(`${result.modifiedCount} document(s) was/were updated with property_type: "Unknown".`);
}


async function deleteListingByName(client, nameOfListing) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .deleteOne({ name: nameOfListing });
    console.log(`${result.deletedCount} document(s) was/were deleted.`);
}

async function deleteListingsScrapedBeforeDate(client, date) {
    const result = await client.db("sample_airbnb")
        .collection("listingsAndReviews")
        .deleteMany({ last_scraped: { $lt: date } });
    console.log(`${result.deletedCount} document(s) was/were deleted.`);
}



async function main() {
    
    const uri = "mongodb+srv://Benjamin:Angelroll12345@cluster0.ce1rirr.mongodb.net/?appName=Cluster0";
    const client = new MongoClient(uri);

    try {
        await client.connect();
        console.log("Connected to MongoDB Atlas!\n");
        await listDatabases(client);

     
        const singleListing = {
            name: "Lovely Loft",
            summary: "A charming loft in Paris",
            bedrooms: 1,
            bathrooms: 1
        };
        await createListing(client, singleListing);

        
        const multipleListings = [
            {
                name: "Beautiful Beach House",
                summary: "Enjoy relaxed beach living with a private beach",
                bedrooms: 4,
                bathrooms: 2.5,
                beds: 7,
                last_review: new Date()
            },
            {
                name: "Infinite Views",
                summary: "Modern home with infinite views from the infinity pool",
                property_type: "House",
                bedrooms: 5,
                bathrooms: 4.5,
                beds: 5
            },
            {
                name: "Private room in London",
                property_type: "Apartment",
                bedrooms: 1,
                bathrooms: 1
            }
        ];
        await createMultipleListings(client, multipleListings);

        
        await findOneListingByName(client, "Infinite Views");

        
        await findListingsWithMinimumBedroomsBathroomsAndMostRecentReviews(client, {
            minimumNumberOfBedrooms: 4,
            minimumNumberOfBathrooms: 2,
            maximumNumberOfResults: 5
        });

       
        console.log("\n--- Updating 'Infinite Views' ---");
        await updateListingByName(client, "Infinite Views", { bedrooms: 6, beds: 8 });
        await findOneListingByName(client, "Infinite Views");

        
        console.log("\n--- Upserting 'Cozy Cottage' ---");
        await upsertListingByName(client, "Cozy Cottage", { 
            name: "Cozy Cottage", 
            bedrooms: 2, 
            bathrooms: 1 
        });
        await findOneListingByName(client, "Cozy Cottage");

        console.log("\n--- Adding 'property_type: Unknown' to all listings without one ---");
        await updateAllListingsToHavePropertyType(client);

        console.log("\n--- Deleting 'Cozy Cottage' ---");
        await deleteListingByName(client, "Cozy Cottage");
        await findOneListingByName(client, "Cozy Cottage");  // confirm deletion


        console.log("\nAll CRUD operations (Create, Read, Update, Delete) completed successfully.");
    } catch (e) {
        console.error("Error:", e);
    } finally {
        await client.close();
        console.log("Connection closed.");
    }
}

main().catch(console.error);