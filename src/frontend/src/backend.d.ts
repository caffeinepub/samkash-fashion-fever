import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Collection {
    id: string;
    tagline: string;
    name: string;
    priceRange: string;
}
export interface BrandInfo {
    tagline: string;
    coreValues: Array<string>;
    description: string;
}
export interface OrderItem {
    productId: string;
    productName: string;
    quantity: bigint;
    price: bigint;
}
export interface Order {
    id: bigint;
    customerName: string;
    status: string;
    createdAt: bigint;
    totalAmount: bigint;
    items: Array<OrderItem>;
    customerEmail: string;
}
export interface UserProfile {
    name: string;
}
export interface Product {
    id: string;
    name: string;
    isNewArrival: boolean;
    category: string;
    rating: bigint;
    price: bigint;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addCollection(collection: Collection): Promise<void>;
    addOrder(order: Order): Promise<void>;
    addProduct(product: Product): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteCollection(collectionId: string): Promise<void>;
    deleteProduct(productId: string): Promise<void>;
    getBrandInfo(): Promise<BrandInfo>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCollections(): Promise<Array<Collection>>;
    getNewArrivals(): Promise<Array<Product>>;
    getOrders(): Promise<Array<Order>>;
    getProducts(): Promise<Array<Product>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getVisitCount(): Promise<bigint>;
    initializeNoUpdate(): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    recordVisit(): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateCollection(collection: Collection): Promise<void>;
    updateOrderStatus(orderId: bigint, status: string): Promise<void>;
    updateProduct(product: Product): Promise<void>;
}
