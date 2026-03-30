import Text "mo:core/Text";
import Map "mo:core/Map";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Order "mo:core/Order";
import Array "mo:core/Array";

import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";


persistent actor {
  // Types
  type Product = {
    id : Text;
    name : Text;
    category : Text;
    price : Nat;
    rating : Nat;
    isNewArrival : Bool;
  };

  module Product {
    public func compare(product1 : Product, product2 : Product) : Order.Order {
      Text.compare(product1.id, product2.id);
    };
  };

  type Collection = {
    id : Text;
    name : Text;
    tagline : Text;
    priceRange : Text;
  };

  module Collection {
    public func compare(collection1 : Collection, collection2 : Collection) : Order.Order {
      Text.compare(collection1.id, collection2.id);
    };
  };

  type BrandInfo = {
    description : Text;
    tagline : Text;
    coreValues : [Text];
  };

  type OrderItem = {
    productId : Text;
    productName : Text;
    quantity : Nat;
    price : Nat;
  };

  module OrderItem {
    public func compare(orderItem1 : OrderItem, orderItem2 : OrderItem) : Order.Order {
      Text.compare(orderItem1.productId, orderItem2.productId);
    };
  };

  type Order = {
    id : Nat;
    customerName : Text;
    customerEmail : Text;
    items : [OrderItem];
    totalAmount : Nat;
    status : Text;
    createdAt : Int;
  };

  module OrderType {
    public func compare(order1 : Order, order2 : Order) : Order.Order {
      Nat.compare(order1.id, order2.id);
    };
  };

  public type UserProfile = {
    name : Text;
  };

  // State
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  var products = Map.empty<Text, Product>();
  var collections = Map.empty<Text, Collection>();
  var orders = Map.empty<Nat, Order>();
  var nextOrderId = 1;
  var visitCount = 0;
  let userProfiles = Map.empty<Principal, UserProfile>();

  let brandInfo : BrandInfo = {
    description = "Samkash Fashion Fever is a modern clothing brand that values style, individuality, and quality.";
    tagline = "Unleash Your Inner Style";
    coreValues = [
      "Quality",
      "Innovation",
      "Customer Focus",
      "Sustainability",
      "Affordability",
    ];
  };

  // User Profile Management
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Product CRUD
  public query ({ caller }) func getProducts() : async [Product] {
    products.values().toArray().sort();
  };

  public query ({ caller }) func getNewArrivals() : async [Product] {
    products.values().toArray().filter(func(product) { product.isNewArrival });
  };

  public shared ({ caller }) func addProduct(product : Product) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add products");
    };
    products.add(product.id, product);
  };

  public shared ({ caller }) func updateProduct(product : Product) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update products");
    };
    products.add(product.id, product);
  };

  public shared ({ caller }) func deleteProduct(productId : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can delete products");
    };
    products.remove(productId);
  };

  // Collection CRUD
  public query ({ caller }) func getCollections() : async [Collection] {
    collections.values().toArray().sort();
  };

  public shared ({ caller }) func addCollection(collection : Collection) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add collections");
    };
    collections.add(collection.id, collection);
  };

  public shared ({ caller }) func updateCollection(collection : Collection) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update collections");
    };
    collections.add(collection.id, collection);
  };

  public shared ({ caller }) func deleteCollection(collectionId : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can delete collections");
    };
    collections.remove(collectionId);
  };

  // Brand info
  public query ({ caller }) func getBrandInfo() : async BrandInfo {
    brandInfo;
  };

  // Orders
  public shared ({ caller }) func addOrder(order : Order) : async () {
    let currentId = nextOrderId;
    let newOrder : Order = {
      order with
      id = currentId;
      status = "pending";
      createdAt = Time.now();
    };
    orders.add(currentId, newOrder);
    nextOrderId += 1;
  };

  public query ({ caller }) func getOrders() : async [Order] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view orders");
    };
    orders.values().toArray().sort();
  };

  public shared ({ caller }) func updateOrderStatus(orderId : Nat, status : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update order status");
    };
    switch (orders.get(orderId)) {
      case (null) {};
      case (?order) {
        let updatedOrder : Order = { order with status };
        orders.add(orderId, updatedOrder);
      };
    };
  };

  // Visit tracking
  public shared ({ caller }) func recordVisit() : async () {
    visitCount += 1;
  };

  public query ({ caller }) func getVisitCount() : async Nat {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view visit count");
    };
    visitCount;
  };

  // Initialize sample data
  public shared ({ caller }) func initializeNoUpdate() : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can initialize data");
    };
    fillProducts();
  };

  func fillProducts() {
    let sampleProducts = [
      (
        "p1",
        {
          id = "p1";
          name = "SAMKASH Justice League Religious T-Shirt";
          category = "Her";
          price = 3200;
          rating = 4;
          isNewArrival = true;
        },
      ),
      (
        "p2",
        {
          id = "p2";
          name = "Abuja Gold Chain";
          category = "Accessories";
          price = 2500;
          rating = 5;
          isNewArrival = true;
        },
      ),
      (
        "p3",
        {
          id = "p3";
          name = "Justice League Hoodie";
          category = "Him";
          price = 9500;
          rating = 4;
          isNewArrival = false;
        },
      ),
      (
        "p4",
        {
          id = "p4";
          name = "Just Daniel Denim Jacket";
          category = "Him";
          price = 8000;
          rating = 3;
          isNewArrival = false;
        },
      ),
      (
        "p5",
        {
          id = "p5";
          name = "SAMKASH Sunglasses";
          category = "Accessories";
          price = 1300;
          rating = 5;
          isNewArrival = true;
        },
      ),
      (
        "p6",
        {
          id = "p6";
          name = "SAMKASH Modern Blazer";
          category = "Her";
          price = 15000;
          rating = 4;
          isNewArrival = false;
        },
      ),
      (
        "p7",
        {
          id = "p7";
          name = "SAMKASH Classic Belt";
          category = "Accessories";
          price = 750;
          rating = 4;
          isNewArrival = false;
        },
      ),
      (
        "p8",
        {
          id = "p8";
          name = "SAMKASH Justice League Red Sneakers";
          category = "Her";
          price = 9000;
          rating = 5;
          isNewArrival = true;
        },
      ),
    ];
    products := Map.fromIter<Text, Product>(sampleProducts.values());

    let sampleCollections = [
      (
        "c1",
        {
          id = "c1";
          name = "Her Collection";
          tagline = "Fierce. Confident. Timeless.";
          priceRange = "7200 - 11000";
        },
      ),
      (
        "c2",
        {
          id = "c2";
          name = "Him Collection";
          tagline = "Classic. Bold. Original.";
          priceRange = "8000 - 14500";
        },
      ),
      (
        "c3",
        {
          id = "c3";
          name = "Accessories";
          tagline = "Complete Your Look";
          priceRange = "650 - 3200";
        },
      ),
    ];
    collections := Map.fromIter<Text, Collection>(sampleCollections.values());
  };
};
