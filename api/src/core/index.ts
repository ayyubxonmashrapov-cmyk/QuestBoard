import "dotenv/config"

export const env = {
    PORT : Number(process.env.PORT),
    DB_URL : String(process.env.DB_URL),
    JWT : {
        ACCESS_SECRET : String(process.env.ACCESS_SECRET),
        REFRESH_SECRET : String(process.env.REFRESH_SECRET),
        ACCESS_EXPIRES_IN : String(process.env.ACCESS_EXPIRES_IN),
        REFRESH_EXPIRES_IN : String(process.env.REFRESH_EXPIRES_IN)
    }
}