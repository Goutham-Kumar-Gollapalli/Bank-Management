import { NavLink } from 'react-router-dom'
import "./Navbar.css"
const Navbar = () => {
  return (
    <div className='navbar'>
        <div className='logo'><h1>Bank Application</h1></div>
        <div className='nav-link'>
             <ul className='list'>
            <li><NavLink to={"/"}>Home</NavLink></li>
            <li><NavLink to={"/about"}>About</NavLink></li>
            <li><NavLink to={"/register"}>Register</NavLink></li>
      </ul>
        </div>
    </div>
  )
}

export default Navbar;
