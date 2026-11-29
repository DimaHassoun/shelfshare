package com.shelfshare.backend.location;

import com.shelfshare.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "pickup_addresses")
public class Location {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 50)
    private String city;

    @Column(nullable = false, length = 100)
    private String street;

    @Column(name = "house_num", length = 10)
    private String houseNum;

    @Column(name = "apartment_num", length = 10)
    private String apartmentNum;

    protected Location() {
    }

    public Location(User owner, String city, String street, String houseNum, String apartmentNum) {
        this.owner = owner;
        this.city = city;
        this.street = street;
        this.houseNum = houseNum;
        this.apartmentNum = apartmentNum;
    }

    public String getId() {
        return id;
    }

    public String getOwnerId() {
        return owner.getId();
    }

    public String getCity() {
        return city;
    }

    public String getStreet() {
        return street;
    }

    public String getHouseNum() {
        return houseNum;
    }

    public String getApartmentNum() {
        return apartmentNum;
    }
}