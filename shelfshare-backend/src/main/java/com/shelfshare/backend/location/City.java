package com.shelfshare.backend.location;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "cities")
public class City {
    @Id
    private Integer code;

    @Column(name = "name_en", nullable = false, length = 100)
    private String nameEn;

    @Column(name = "name_he", nullable = false, length = 100)
    private String nameHe;

    protected City() {
    }

    public Integer getCode() {
        return code;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getNameHe() {
        return nameHe;
    }
}
