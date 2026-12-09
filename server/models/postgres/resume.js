"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Resume extends Model {
    static associate(models) {
      Resume.belongsTo(models.User, {
        foreignKey: "userId",
        as: "author",
      });
    }
  }

  Resume.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      skills: {
        type: DataTypes.JSON,
        defaultValue: [],
      },
      experience: {
        type: DataTypes.STRING,
        defaultValue: "",
      },
      education: {
        type: DataTypes.STRING,
        defaultValue: "",
      },
      about: {
        type: DataTypes.TEXT,
        defaultValue: "",
      },
      salaryExpected: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      views: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: "Resume",
      tableName: "Resumes",
    },
  );

  return Resume;
};
